# The crafts inside XRTailor

A map of the skills, crafts and techniques used by
[XRTailor](https://github.com/openxrlab/xrtailor), OpenXRLab's GPU cloth simulator, organised in
layers in the way a web application divides into networking, API design, database and so on.

This map comes from reading the repository checked out in `work/xrtailor` (version 1.9.0, commit
`a5a4a1c`) together with its 11 git submodules, its vendored libraries and its documentation.
Paths below are relative to `work/xrtailor/`, and `src/…` and `include/…` mean
`xrtailor/src/…` and `xrtailor/include/xrtailor/…`.

The last section, **"Plan: adding these crafts to the flashcards tree"**, divides the content
into 16 numbered batches of related decks, with where each one goes in the tree, its decks and
card topics, its tags and its links.

---

## 0. The big picture

XRTailor takes a **body in motion** (an SMPL body driven by motion capture, a glTF character with
skeletal animation, or arbitrary OBJ obstacles) and **garments** (triangle meshes made in a
pattern-making tool). It simulates how the garments move, fold and collide on the GPU, and writes
the result as **Alembic or OBJ sequences**, mainly to **generate large synthetic datasets** (for
machine learning) and secondarily for animation and games.

With the web server picture in mind, here is the same idea for XRTailor, from the top
(what the user sees) down to the metal:

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ L13 Operations: batch/headless runs, Docker, virtual displays, dataset production │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L12 Asset authoring: sewing patterns, draping, UV layout, annotation of garments  │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L11 Data interchange: OBJ, glTF, NPZ/AMASS, Alembic, JSON configs                 │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L10 Engine & tooling: actor/component engine, game loop, OpenGL viewer, ImGui,    │
│     mouse interaction, logging, timing                                            │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L9  Digital humans & character animation: SMPL/SMPL-X, blend shapes, LBS,         │
│     glTF skinning, transferring the body's skinning to garments                   │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L8  Collision response: contact constraints, SDF, repulsion, impact zones,        │
│     untangling (ICM / global intersection analysis)                               │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L7  Numerical optimisation: augmented Lagrangian, descent methods, line search    │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L6  Collision detection: BVH (LBVH), spatial hashing, DCD/CCD primitive tests,    │
│     culling                                                                       │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L5  Solvers: PBD/XPBD, sub-stepping, Gauss-Seidel vs Jacobi, graph colouring,     │
│     relaxation, Chebyshev acceleration                                            │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L4  Physical modelling of cloth: springs, XPBD constraints, FEM membrane strain,  │
│     bending energies, long range attachments, damping, friction                   │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L3  Geometry processing: mesh data structures, adjacency, topology queries,       │
│     geodesics                                                                     │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L2  Computational geometry & numerics: vectors/matrices, quaternions, barycentric │
│     coordinates, robust root finding, floating point robustness                   │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L1  GPU programming: CUDA kernels, atomics, shared memory, reductions, scans,     │
│     sorts, Thrust/CUB, CUDA–OpenGL interop, GPU timing                            │
├───────────────────────────────────────────────────────────────────────────────────┤
│ L0  Build, toolchain & platform: nvcc, CMake, submodules, dependency builds,      │
│     MSVC/gcc, Docker images, packaging                                            │
└───────────────────────────────────────────────────────────────────────────────────┘
        ⟂ cross-cutting: research literacy (reading SIGGRAPH papers), documentation,
          code style tooling, debugging/visualisation of numerical code
```

As with web servers, each layer is a craft of its own with its own vocabulary, failure modes and
experts. Someone can be excellent at L1 (CUDA) and know nothing about L4 (continuum mechanics),
just as a web developer can master HTTP and ignore database permissions. XRTailor is interesting
because it needs almost all of them at once.

The two **solver modes** cut through the layers like two product lines:

| | **Swift mode** (real time) | **Quality mode** (offline accuracy) |
|---|---|---|
| Cloth model | XPBD distance (stretch) + dihedral bending | FEM orthotropic strain + isometric bending |
| Steps | several substeps × ~10 iterations | 1 substep × ~200 iterations |
| Obstacle collisions | PBD contact constraints (VF/EE DCD, VF ray-cast CCD), refreshed in "collision passes" | Impact zone optimisation (CCD + augmented Lagrangian on the GPU) |
| Self collisions | Particle–particle with a spatial hash (radius based) | Repulsion (imminent + PBD) then impact zones, then untangling (ICM + GIA) |
| Broad phase | LBVH on the obstacle, spatial hash on the cloth | LBVH on cloth and obstacle |

Code: `src/pipeline/base/ClothSolverBase.cpp`, functions `SimulateSwift()` and
`SimulateQuality()`, is the best single place to see how all the layers are put together.

---

## L0. Build, toolchain and platform

The "DevOps of native GPU code". Often underestimated, and the docs themselves say *"Building
XRTailor from source is a non-trivial task."*

### 0.1 The CUDA toolchain (nvcc)
- **What**: compiling `.cu` files with NVIDIA's compiler, which splits each file into host code
  (passed to gcc/MSVC) and device code (compiled to PTX/SASS for a GPU architecture).
- **In XRTailor** (`CMakeLists.txt`):
  - `CMAKE_CUDA_ARCHITECTURES` defaults to `75` (Turing). Choosing **compute capabilities**
    (`sm_75`, `sm_86`, …) is a craft of its own: binaries built for the wrong architecture fail
    or JIT-compile slowly at start-up.
  - `CUDA_SEPARABLE_COMPILATION ON` + `CUDA_RESOLVE_DEVICE_SYMBOLS ON`: **relocatable device
    code**, needed because device functions and `__device__` variables live in other translation
    units than the kernels that use them (e.g. `__device__ bool has_uncolored` in the graph
    colouring, `__constant__ SimParams d_params`).
  - Flags `--use_fast_math` (faster, less accurate transcendental functions and denormal
    flushing, which matters for a simulator that also offers a *double precision* option),
    `--expt-extended-lambda` (device lambdas passed to Thrust, e.g. in
    `GlobalIntersectionAnalysis.cu`), `--expt-relaxed-constexpr`, `-lineinfo` (source line
    mapping for profilers), `-Xcudafe --diag_suppress=…` (silencing front-end warnings).
  - Precompiled headers for both C++ and CUDA (`core/Precompiled.h`).
- **Skill involved**: knowing which flags change numerical results, which ones change build
  times, and how host/device compilation interacts with C++ templates.

### 0.2 CMake for a mixed C++/CUDA project
- `check_language(CUDA)` / `enable_language(CUDA)`, generator expressions
  `$<$<COMPILE_LANGUAGE:CUDA>:…>` to pass different flags to nvcc and to the host compiler,
  `configure_file` to generate `Version.hpp` from `Version.hpp.in`, `GLOB_RECURSE` sources,
  a `GroupSources` macro that mirrors folders in Visual Studio's solution explorer.
- Build option `XRTAILOR_USE_DOUBLE` that switches the whole engine between `float` and
  `double` (`core/Scalar.hpp`): a compile-time **precision policy**.

### 0.3 Dependency management with git submodules and a local install prefix
- 11 submodules (alembic, cnpy, cxxopts, eigen, glfw, glm, imath, jsoncpp, spdlog, vcglib,
  zlib) pinned to exact commits, plus vendored single-file libraries (glad, imgui, tinygltf,
  stb_image, NVIDIA's `helper_cuda.h`/`helper_math.h`).
- `scripts/build_dependencies.sh` / `.bat`: builds each dependency with CMake + Ninja and
  installs it into `install/<name>`, in dependency order (Imath before Alembic, zlib before
  cnpy), with per-library options (`-DGLFW_BUILD_WAYLAND=OFF`, `-DCMAKE_POLICY_VERSION_MINIMUM`,
  …). Header-only libraries (glm, eigen, vcglib, cxxopts) are used straight from `3rd_party`.
- **Craft**: building a C++ dependency tree by hand (no Conan/vcpkg), dealing with static vs
  shared libraries (`libAlembic.so` and `libImath` shared, the others static), ABI and runtime
  library mismatches on Windows (`/MD`), and CMake package discovery (`Imath_DIR`,
  `CMAKE_PREFIX_PATH`).

### 0.4 Cross-platform native development
- Windows (Visual Studio 2019, MSVC flags `/Zc:preprocessor /MP /Gy /MD`, `_USE_MATH_DEFINES`,
  `_CRT_SECURE_NO_WARNINGS`, DPI awareness) and Linux (gcc 8, `-O3 -funroll-loops`, `stdc++fs`
  for `std::filesystem` on older libstdc++).
- Path handling, line endings (some files start with a UTF-8 BOM, `﻿#pragma once`), and the
  differences between compilers' C++17 support.

### 0.5 Containers for GPU software
- `Dockerfile` based on `nvidia/cudagl:11.3.0-devel-ubuntu16.04`: an image with both CUDA **and
  OpenGL** (because the engine needs a GL context even to simulate). Running it requires the
  NVIDIA container runtime. Uses Chinese mirrors (Aliyun, Tsinghua PyPI) for apt/pip, which is a
  practical skill of its own when building images behind the Great Firewall or a corporate proxy.

### 0.6 Binary packaging and distribution
- `tools/pack_dependency.py`: runs `ldd` on the executable and copies every shared library next
  to it, to produce a self-contained Linux release; the Windows release ships the DLLs.
- **Craft**: knowing about `rpath`, `LD_LIBRARY_PATH`, which libraries must *not* be bundled
  (the NVIDIA driver's `libcuda.so`, `libGL`), and driver/toolkit compatibility (the docs ask
  for driver ≥ 515 and CUDA 11.3–12.0).

---

## L1. GPU programming (CUDA)

The equivalent of "low-level networking": everything above runs on it. About 120 kernels in the
code base (`.cu` files), plus Thrust and CUB calls.

### 1.1 The data-parallel mindset: one thread per element
- Almost every kernel follows the pattern *one thread per vertex / edge / face / constraint /
  candidate pair*: `GET_CUDA_ID(id, n)` computes `blockIdx.x * blockDim.x + threadIdx.x` and
  returns if out of range (`core/Common.cuh`).
- Launch configuration is wrapped in macros: `CUDA_CALL(kernel, n)(args…)` computes the grid
  with `ComputeGridSize` (blocks of 256 threads). Knowing how to choose block sizes, occupancy,
  registers per thread and when this simple scheme is not enough is part of the craft.
- Turning a sequential algorithm (Gauss-Seidel, flood fill, tree construction, Dijkstra) into a
  data-parallel one is **the** central skill of the project, and it reappears at every layer.

### 1.2 Memory model and data layout
- Global memory through `thrust::device_vector<T>` and raw pointers obtained with
  `thrust::raw_pointer_cast` (`pointer(v)` helper in `core/DeviceHelper.cuh`).
- **Mesh as a pointer graph on the GPU**: `Node`, `Edge`, `Face` structures allocated from a
  `MemoryPool` (`memory/MemoryPool.cuh`, 1,000,000-element pools) and linked by device pointers
  (`Face::nodes[3]`, `Edge::nodes[2]`, kernels take `Node**`), the style of ARCSim and I-Cloth.
- **Data layout design** is a craft of its own: *array of structures* (one struct per vertex,
  easy to write, pointer-friendly) versus *structure of arrays* (one array per field, so that
  neighbouring threads read neighbouring addresses and memory accesses **coalesce**), padding and
  alignment, and indices versus pointers (indices survive reallocation and host/device copies).
- **CSR-style adjacency on the GPU**: neighbour lists flattened into one array plus a prefix-sum
  offset array (`obstacle_nb_vf` + `obstacle_nb_vf_prefix`, the same for edge–face adjacency).
- `__constant__` memory for read-only simulation parameters broadcast to all threads
  (`__device__ __constant__ SimParams d_params` in `predictive_contact/Solver.cu`,
  `SetSimulationParams`).
- **Shared memory**: used to compare neighbouring hash keys (`FindCellStart_Kernel` in
  `SpatialHashGPU.cu`) and for block reductions in the impact zone optimiser.

### 1.3 Atomics and race conditions
- `atomicAdd` on floats to accumulate position corrections from several constraints onto one
  vertex (stretch, bending, FEM kernels).
- **Custom atomics built from `atomicCAS`**: `AtomicMinFloat`/`AtomicMinDouble`/`AtomicMax…`
  reinterpret the float bits as integers and loop on compare-and-swap
  (`broad_phase/lbvh/BVHHelper.cu`), because CUDA has no native float min/max atomics.
- `atomicCAS` as a **"second thread through wins" flag** in bottom-up BVH refitting
  (`AssignAABBCAS_Kernel`): the first child to arrive stops, the second computes the parent
  box. A classic lock-free tree pattern.
- `AtomicAddX(nodes, idx, corr, reorder)`: an attempt at controlling accumulation order.
- **Craft**: reasoning about which writes can collide, when atomics serialise and hurt
  performance, and the **non-determinism** they introduce (floating point addition is not
  associative, so two runs may differ bit for bit), which matters when you generate datasets.

### 1.4 Parallel primitives: scan, sort, reduce, compaction
The vocabulary of GPU algorithm design, used everywhere:
- **Prefix sums (scan)**: `thrust::inclusive_scan` turns per-thread counts into write offsets.
  The **two-pass "count then fill"** pattern (`CountPairs_Kernel` → scan → `FindPairs_Kernel` in
  `BVH.cu`) is how you produce variable-length output in parallel without dynamic allocation.
- **Sorting**: `thrust::sort`, `thrust::sort_by_key`, `thrust::stable_sort_by_key` (Morton
  codes), and **CUB's radix sort** (`cub::DeviceRadixSort::SortPairs` in `SpatialHashGPU.cu`,
  with the comment *"cub::sort outperform thrust (roughly half time)"*, and a cached temporary
  storage buffer). Limiting the number of sorted bits (`max_bit = ceil(log2(table_size))`) is a
  radix-sort optimisation.
- **Segmented operations**: `reduce_by_key`, `inclusive_scan_by_key`, `unique_by_key` to group
  impacts per node or per zone (`impact_zone/Entry.cu`, `ParallelOptimizer.cu`).
- **Stream compaction**: `thrust::remove_if` with "is null" functors (`IsNull` in
  `DeviceHelper.cuh`) to drop empty slots after a kernel wrote a fixed-size buffer with holes.
- **Reductions**: `thrust::reduce`, and hand-written **shared-memory tree reductions with a
  final warp-synchronous step** (`WarpReduce` on a `volatile` shared array, templated on block
  size, in `ParallelOptimizer.cu`). **Warp-level programming** is a sub-craft: the classic
  `volatile` shared-memory unrolled warp reduction relies on the 32 threads of a warp running in
  lockstep, an assumption that stopped holding with independent thread scheduling (Volta, 2017);
  current practice uses warp shuffle intrinsics (`__shfl_down_sync`) and cooperative groups.

### 1.5 Random numbers on the GPU
- cuRAND per-thread generators (`curand_init(seed, idx, 0, &state)`, `curand_uniform`) in the
  randomised graph colouring (`graph_coloring/Base.cu`), seeded by a `SeedGenerator` for
  reproducibility.

### 1.6 Synchronisation, errors and timing
- `cudaDeviceSynchronize()` between phases, `checkCudaErrors(...)` and `CUDA_CHECK_LAST()` after
  launches (kernel errors are asynchronous and show up at the next synchronising call: knowing
  that is half of CUDA debugging).
- **GPU timing with CUDA events** (`cudaEventRecord`, `cudaEventElapsedTime`) in
  `utils/Timer.hpp`, with scoped timers (`ScopedTimerGPU timer("Solver_HashSort")`) that feed
  the GUI's timing table. Measuring GPU time with CPU clocks is a common mistake this avoids.
- `printf` from kernels behind `#ifdef …_DEBUG` macros: the low-tech but common way to debug
  kernels.

### 1.7 CUDA–OpenGL interoperability
- `cudaGraphicsGLRegisterBuffer`, `cudaGraphicsMapResources`,
  `cudaGraphicsResourceGetMappedPointer` (`physics/PhysicsMesh.cu`, `RegisteredBuffer`): CUDA
  kernels write the simulated vertex positions and normals **directly into the OpenGL vertex
  buffer**, so rendering needs no GPU→CPU→GPU round trip (`updateRenderingData_Kernel`).
- **Craft**: context and resource lifetime rules, mapping/unmapping, and doing it in a
  headless setting.

### 1.8 Precision engineering
- A single `Scalar` type (`float` or `double`, `core/Scalar.hpp`), with `glm::vec3`/`dvec3`
  aliases and different epsilons. The docs explain that continuous collision detection gives
  false negatives in single precision and that *"artifacts are negligible when using
  double-precision"*. Choosing where double precision is worth its cost on consumer GPUs (where
  FP64 runs 1/32 or 1/64 as fast as FP32) is a real craft.
- Rendering always uses single precision (`static_cast<glm::vec3>` in the interop kernel).

### 1.9 GPU algorithm engineering for irregular problems
Beyond kernels, XRTailor needs GPU versions of irregular algorithms. Each one is a small
research topic:
- tree construction (LBVH, L6), tree traversal without a stack (L6),
- graph colouring (L5),
- connected components / flood fill (impact zones and intersection islands, L8). Depth-first
  flood fill is inherently sequential; the GPU alternatives are label propagation (each element
  repeatedly takes the minimum label of its neighbours until nothing changes) and union–find with
  atomic operations. `FloodFillColoring_Kernel` in `ImpactZoneHelper.cu` shows the sequential
  form (one thread, explicit stack),
- variable-sized outputs (pairs, contacts, impacts): pre-sized buffers + compaction.

---

## L2. Computational geometry and numerical foundations

The "maths library" layer. Small, but everything rests on its correctness.

### 2.1 Linear algebra for 3D
- **glm** (`Vector3`, `Mat3`, `Mat4`, `Mat3x2`, …) on both host and device for small
  fixed-size vectors and matrices; **Eigen** for the dense and sparse matrices of the SMPL body
  model (L9); NVIDIA's `helper_math.h` for CUDA vector types.
- Column-major vs row-major conventions (glm and OpenGL are column-major, the SMPL code notes
  `NOTE: col major` and `ColMajor because I notice a speedup while profiling`). Mixing them up
  is a classic bug.
- Homogeneous coordinates and affine transforms (model matrices, `inv_cur_transform` of
  colliders, joint transforms stored as 3×4 matrices).

### 2.2 Rotations
- **Quaternions** (`math/Quaternion.cuh`): composition, conversion to matrices, **slerp** for
  animation interpolation (L9); Euler angles in configs (`ROTATION` of obstacles); axis-angle in
  SMPL poses (Rodrigues formula).
- Up-axis conventions: AMASS motion is Z-up, the engine is Y-up (`amass_x_rotation_` in the SMPL
  pipeline); Marvelous Designer exports are set to "(X, Y(Up), Z)" in metres.

### 2.3 Barycentric coordinates
- Everywhere: the closest point on a triangle (VF tests), points on edges (EE tests), binding a
  cloth vertex to a body triangle (`SkinParam {u, v, w, idx0, idx1, idx2}`), transferring
  skinning weights and blend shapes from body to garment (L9), distributing collision impulses
  to the vertices of a triangle with the right weights.

### 2.4 Geometric primitive tests (`math/BasicPrimitiveTests.cu`, `MathFunctions.cu`)
- Closest point of a point to a triangle, with the Voronoi-region case analysis from Ericson's
  *Real-Time Collision Detection* (`NearestPoint`).
- Closest points between two segments (`ClosestPtSegmentSegment`).
- Ray/segment–triangle intersection (`RayIntersect`, `LineTriangleIntersects`, scalar triple
  products and same-sign tests).
- Signed vertex–face and edge–edge distances with normals and weights (used by CCD).
- Triangle area, face normal, cotangent of an angle (`CotTheta`, for bending), mixed product.
- **Craft**: these look easy but degenerate cases (parallel edges, zero-area triangles,
  points exactly on edges) are where simulators explode, hence all the `EPSILON` guards and
  `isnan` checks.

### 2.5 Robust root finding
- **Cubic equation solving** for continuous collision detection: `SolveCubic` finds the
  critical points with a numerically stable quadratic formula (`q = -(b + sign(b)√d)/2`, which
  avoids catastrophic cancellation), brackets the roots between them and polishes each with
  **Newton's method** (`NewtonsMethod`, 100 iterations, tolerance 1e-6). This is the ARCSim
  approach.
- **Craft**: numerical analysis (conditioning, cancellation, tolerances relative to the scale
  of the data). The CCD literature (Wang et al. 2021, cited in the docs) shows that most
  floating point CCD root finders miss collisions in corner cases.

### 2.6 Floating point robustness in general
- Choosing epsilons (`EPSILON = 1e-6`, thresholds `1e-12 * |q|` in the quadratic solver),
  clamping (`acos` of a dot product clamped to [0, 1]), guarding divisions by near zero
  (`distance + EPSILON`), early exits when a gradient norm is tiny. Simulation code is full of
  these decisions, and each one changes behaviour.

---

## L3. Geometry processing (triangle meshes)

The layer that knows what a mesh *is*: vertices, edges, faces and how they connect.

### 3.1 Mesh data structures and the VCG library
- `runtime/mesh/Types.hpp` builds a `TailorMesh` type from **vcglib** (the library behind
  MeshLab) by composing components: vertex–face and vertex–edge adjacency, face–face and
  edge–face adjacency, per-wedge normals and texture coordinates, marks and bit flags. vcglib's
  "compose your mesh type from mixins" template style is a craft of its own (hard to learn,
  very powerful).
- Navigation with **half-edge style iterators** (`vcg::face::Pos`), "star" queries
  (`VVStarVF` = 1-ring vertex neighbours, `VEStarVE`, `EFStarFF`, `FFExtendedStarFF`), and
  marking to visit each element once (`tri::Mark`, `IsMarked`, `UnMarkAll`).
- **Mesh cleaning**: `RemoveDuplicateVertex`, `RemoveUnreferencedVertex`, then rebuilding the
  topology (`UpdateTopology::FaceFace`). Garments exported from design tools arrive with
  duplicated seam vertices; knowing when to weld and when not to is a craft.

### 3.2 Topology queries used by the simulator
- **Boundaries** (`vcg::face::IsBorder`, boundary loops in `Mesh.cpp`): cuffs, hems, waistlines.
- **Non-manifold edges** (an edge shared by more than two faces): appear at seams where several
  panels meet. Used by the `NONMANIFOLD_EDGES` binding mode.
- **UV islands**: connected regions in texture space, found by walking face neighbours whose
  shared edge has matching UV indices (`Mesh.cpp`). Used by the `UV_ISLAND` binding mode: the
  pattern pieces of a garment become selectable regions.
- **Edge lists and dihedral quadruples**: building the stretch constraints (one per edge) and
  the bending constraints (the four vertices of the two triangles sharing an interior edge,
  `ClothSolverHelper.cpp`).
- **Vertex normals** recomputed every frame on the GPU (`UpdateNormals`).

### 3.3 Geodesic distances
- `utils/Geodesic.cpp`: **Dijkstra's algorithm** with a priority queue over the mesh edges,
  from each attachment vertex, giving the *graph* geodesic distance (an approximation of the
  true surface geodesic). Used as the rest length of **geodesic long range attachments** (L4),
  which are better than Euclidean ones because a sleeve's tip is far from the shoulder along
  the cloth even if it is close in space.
- Exact surface geodesics (fast marching, the heat method, MMP) are a deeper craft that the
  project does not need.

### 3.4 Representative triangles and connectivity-based culling
- `physics/representative_triangle/RTriangle.cu`: each vertex and edge is assigned to exactly
  one of its adjacent triangles (bit flags per triangle), so that when two triangles are tested,
  shared vertices and edges are tested once, not up to six times (Curtis et al. 2008). This is a
  geometry-processing trick serving collision detection (L6).

### 3.5 GPU-friendly mesh representations
- Turning CPU half-edge structures into flat GPU arrays (`BuildVFAdjacency`,
  `BuildDeviceEFAdjacency`), and keeping consistent indices between the vcglib mesh, the GPU
  `Node`/`Edge`/`Face` pools and the OpenGL buffers.

---

## L4. Physical modelling of cloth

The layer that says *what cloth is* physically: which energies resist which deformations.
Comparable to the "data model" layer of an application: choices here decide what can be
expressed at all.

### 4.1 Classical mechanics and the mass–spring view
- Newton's second law, mass and inverse mass per vertex (inverse mass 0 = pinned vertex, used
  for attachments and for the vertex grabbed with the mouse), gravity, velocities, damping
  (`DAMPING`, `v *= 1 - damping·dt` in `Finalize_Kernel`), velocity clamping (`MAX_SPEED`).
- Potential energy and forces as negative gradients, Hooke's law (the docs' "Mass–Spring
  System" page derives everything from there).

### 4.2 Constraint-based modelling (PBD/XPBD constraints)
Each physical behaviour is written as a **constraint function** C(x) that is zero at rest,
together with its gradient:
- **Stretch / distance constraint**: C = |x₁ − x₂| − L for each edge
  (`BasicSolverHelper.cu`, `SolveStretch_Kernel`), with a **compliance** α (inverse stiffness).
  The docs recommend zero stretch compliance because gravity alone overstretches cloth.
- **Dihedral bending constraint**: the angle between the two triangles sharing an edge, with
  the derivative formulas of the original PBD paper (`SolveBend_Kernel`).
- **Long range attachments (LRA)**: an inequality constraint per vertex, "do not get farther
  than (stretchiness × rest distance) from the attachment point", with Euclidean or geodesic
  rest distances (`LongRangeAttachments.cu`, Kim et al. 2012). A cheap trick from games that
  removes the "rubbery" look of iterative solvers.
- **Binding constraints**: a cloth vertex is tied to a point on the body given by barycentric
  coordinates on a body triangle, with a maximum distance and a stiffness, acting only when the
  distance exceeds the limit (`BindingConstraint.cu`). Used for belts and elastic waistbands
  and as a safety net when collisions fail on fast limbs.
- **Collision constraints** (L8) are written in the same language.
- **Craft**: deriving constraint gradients by hand (error-prone; sign errors give explosions)
  and choosing between equality and inequality constraints.

### 4.3 Continuum mechanics and the finite element method (Quality mode)
- **FEM strain model** (`FEMHelper.cu`, `ComputeStrainCorrection`), following Bender et al.
  2014 *"Position-based simulation of continuous materials"*:
  - each triangle is an element with a **rest-shape matrix** computed in a local 2D frame and
    inverted once (`ComputeStrainMeta`, `inv_rest_mat`, area);
  - **deformation gradient** F (3×2) from the current positions;
  - **Green–Lagrange strain** ε = ½(FᵀF − I);
  - an **orthotropic elasticity tensor** C built from Young's moduli in the warp and weft
    directions (`XX_STIFFNESS`, `YY_STIFFNESS`), a shear modulus (`XY_STIFFNESS`) and two
    **Poisson ratios** (`XY_POISSION_RATIO`, `YX_POISSION_RATIO`): this is the
    **Saint Venant–Kirchhoff** material for a membrane, and it is what gives *anisotropy*
    (woven fabric stretches differently along threads and on the bias);
  - stress S = C : ε, **first Piola–Kirchhoff stress** P = F S, strain energy ψ = ½ ε : S,
    and the energy used as a PBD constraint whose gradient is the elastic force.
- **Isometric bending model** (`ComputeHessianEnergy`, `SolveIsometricBending_Kernel`): for
  nearly inextensible surfaces the bending energy is a **constant quadratic form** of the four
  vertex positions, built from the **cotangent weights** of the two triangles (Bergou et al.
  2006 *"A quadratic bending model for inextensible surfaces"*). The 4×4 matrix Q is
  precomputed once at rest; each iteration only evaluates ½ xᵀQx. A beautiful example of
  discrete differential geometry used for speed.
- **Craft**: continuum mechanics (strain and stress measures, constitutive models, material
  parameters), discrete differential geometry (cotangent Laplacian, discrete curvature), and
  translating textile measurements into parameters (a craft in itself in the garment industry:
  fabric testing, Kawabata measurements).

### 4.4 Friction and contact physics
- Coulomb-like friction on SDF and particle contacts: the tangential part of the relative
  displacement is removed up to a fraction of the normal correction (`ComputeFriction` in
  `ClothSolverHelper.cu`, `FRICTION` parameter).
- Obstacle mass (`OBSTACLE_MASS = 1e3`) in the impact zone solver: treating the body as nearly
  immovable without dividing by an infinite mass.
- Collision **thickness**: cloth is modelled with a small thickness (`THICKNESS`,
  `IMMINENT_THICKNESS`, `PBD_THICKNESS`, `SDF_COLLISION_MARGIN`) to keep layers apart, which is
  the main lever for avoiding visible interpenetrations.

---

## L5. Time integration and constraint solvers

The "transaction engine" of the simulator: how state advances from one frame to the next while
keeping all constraints satisfied.

### 5.1 Time integration schemes
- **Explicit Euler** (unstable for stiff cloth), **implicit Euler** (Baraff–Witkin 1998, stable
  but needs a Hessian and a large sparse linear solve each step), and **position-based
  dynamics** (PBD) which XRTailor uses. The docs explain the choice and derive XPBD from
  implicit Euler written as an optimisation problem (the "variational" view of implicit
  integration: minimise ½‖x − x̃‖²_M / Δt² + E(x)).
- The PBD loop (`PredictPositions_Kernel` → constraint iterations → `Finalize_Kernel`):
  predict x̃ = x + Δt·v + Δt²·g, project constraints, then set v = (x − x₀)/Δt.

### 5.2 XPBD: compliance and Lagrange multipliers
- XPBD (Macklin et al. 2016) keeps a **Lagrange multiplier λ per constraint**, reset at the
  first iteration of each substep, and updates Δλ = (−C − α̃λ) / (∇C M⁻¹ ∇Cᵀ + α̃) with
  α̃ = α/Δt². This makes the stiffness independent of the number of iterations and of the time
  step, unlike plain PBD whose stiffness parameter is "fake". Visible in `SolveStretch_Kernel`
  and `SolveIsometricBending_Kernel`.
- **Craft**: the Schur complement derivation, understanding why XPBD approximates the Hessian
  by the mass matrix and what that costs in convergence.

### 5.3 Sub-stepping ("small steps")
- `NUM_SUBSTEPS` × `NUM_ITERATIONS`: Macklin et al. 2019 showed that many substeps with one
  iteration each beat few substeps with many iterations. Swift mode uses several substeps; the
  docs report that Quality mode keeps 1 substep because more caused jitter with its collision
  handling. Tuning this budget is a practical craft.

### 5.4 Gauss-Seidel vs Jacobi on the GPU
- **Gauss-Seidel**: each constraint sees the corrections of the previous ones. Converges well,
  but is sequential.
- **Jacobi**: all constraints computed in parallel from the same state; corrections are
  accumulated in a `deltas` buffer with a `delta_counts` counter and **averaged**
  (`ApplyDeltas_Kernel`), scaled by a **relaxation factor** (`RELAXATION_FACTOR = 0.25`,
  a form of under-relaxation; values too small don't converge, too large overshoot). Used for
  particle self-collisions, EE contacts and repulsion (Macklin et al. 2014 "Unified particle
  physics" style).
- **Multi-colour Gauss-Seidel** (next section) is the compromise XRTailor uses for the cloth
  constraints.

### 5.5 Graph colouring for parallel Gauss-Seidel
- Build the **constraint graph** (two constraints are adjacent when they share a vertex), colour
  it so that no two adjacent constraints have the same colour, then solve one colour at a time:
  inside a colour, constraints touch disjoint vertices and can run in parallel without
  conflicts (Fratarcangeli et al. 2016, *Vivace*).
- `graph_coloring/Base.cu` implements a **randomised parallel colouring** with per-node
  palettes: each uncoloured node picks a random colour from its palette (palette size = degree
  / shrinking factor + 1), conflicts are resolved by a priority rule (the higher index keeps its
  colour), accepted colours are removed from neighbours' palettes, and nodes whose palette
  becomes empty get a new colour ("**feed the hungry**"). Separate colourings exist for stretch,
  bending, FEM strain, isometric bending and meshes (`graph_coloring/impl/`).
- Fewer colours = more parallelism per pass, and balanced colour classes keep the GPU busy on
  every pass: colouring quality is measured, not just correctness.
- **Craft**: graph theory (chromatic number, greedy and randomised colourings such as
  Jones–Plassmann or Luby), and its practical use in parallel numerical solvers.

### 5.6 Convergence acceleration
- **Chebyshev semi-iterative acceleration** (Wang 2015): extrapolate
  x ← ω(x_new − x_prev) + x_prev with a schedule for ω based on the estimated spectral radius.
  See `ChebyshevAccelerate_Kernel` in the impact zone optimisers (`Optimizer.cu`,
  `ParallelOptimizer.cu`).
- **Successive over-relaxation** (SOR): scale each correction by a factor ω (> 1 to accelerate,
  < 1 to stabilise); an option sketched in the stretch solver.
- **Craft**: knowing iterative linear solver theory (Jacobi, Gauss-Seidel, SOR, Chebyshev,
  conjugate gradient) and how it transfers to non-linear constraint projection.

### 5.7 Scheduling the loop
- **Interleaving collisions with internal constraints**: in Swift mode, collision constraints
  are regenerated only `NUM_COLLISION_PASSES` times per frame and reused in between
  (`frequency = substeps × iterations / passes`), and the animated obstacle is **interpolated
  between its previous and next pose** at each pass (`obstacle_->Interpolate`,
  `UpdateMidstepNormals`, `RefitMidstep`) so that a fast-moving arm is seen at intermediate
  positions within the frame.
- **Spatial hash rebuild every n substeps** (`INTER_LEAVED_HASH = 3`).
- **Pre-simulation frames** (`NUM_PRE_SIMULATION_FRAMES = 120`): letting the garment settle on
  the static body before the motion starts, and not recording them.
- **Fixed time step** of 1/60 s (`Timer::FixedDeltaTime`, `NextFixedFrame`) separated from the
  rendering rate (L10).
- **Craft**: budgeting work per frame like a game engine programmer; knowing which quantities
  can be cached across iterations.

---

## L6. Collision detection

Answering "which primitives are touching or about to touch?" quickly, among millions of
candidate pairs. Divided, like in the literature, into a **broad phase** (cull pairs cheaply)
and a **narrow phase** (exact tests).

### 6.1 Bounding volume hierarchies: parallel LBVH construction
`physics/broad_phase/lbvh/BVH.cu` (50 KB, the biggest file) implements Karras 2012 *"Maximizing
parallelism in the construction of BVHs, octrees, and k-d trees"*:
1. compute an AABB per triangle (`Bounds`, inflated by a tolerance along the normal and, for
   CCD, enclosing the triangle at the start and end of the step);
2. reduce all boxes to the scene box (`thrust::reduce`);
3. compute a **30-bit Morton code** per triangle centroid (interleaving the bits of quantised
   x, y, z: a **space-filling Z-order curve**);
4. sort the triangles by Morton code (`stable_sort_by_key`); if two codes are equal, extend to
   **64-bit codes with the index appended** to make them unique;
5. build all internal nodes **in parallel**, each thread finding the range it covers and its
   split point from the **longest common prefix** of neighbouring codes (`__clz` /
   `__clzll`, count leading zeros);
6. compute the internal boxes **bottom-up** with the atomic flag trick (L1.3);
7. build **escape index tables** for stackless traversal.
- **Refit vs rebuild**: when the mesh only deforms, the hierarchy is kept and only boxes are
  updated (`Update`, `RefitMidstep`); rebuilding is more expensive but keeps the tree tight.
  Quality mode rebuilds the cloth BVH every frame and refits the obstacle's.
- **Masks**: `SMPLH_mask.txt` in the assets excludes body triangles (hands, head) from the BVH
  (`ENABLE_COLLISION_FILTER`).

### 6.2 BVH traversal on the GPU
- **Stack-based traversal** (`QueryDevice`, a 64-entry local stack, also used for
  nearest-point queries with distance pruning) vs **stackless traversal** with escape indices
  (Damkjær 2007): each node stores where to go when its box is rejected or its subtree is
  finished, so a thread walks the tree with a single index and no stack. Avoids stack overflow
  on deep trees and reduces local memory traffic.
- **BVH vs BVH traversal** (cloth against obstacle: `Traverse(bvh_lhs, bvh_rhs, …)`), **self
  traversal** (cloth against itself), point queries, segment queries (`QueryDeviceStackless`
  with p0, p1 for ray-cast CCD), and the two-pass count/fill pattern for the result pairs.
- **Nearest-point queries** for skinning transfer (`QueryNearestBarycentricClothToObstacle`):
  the same BVH serves geometry processing, not only collisions.

### 6.3 Spatial hashing
`broad_phase/spatial_hash/SpatialHashGPU.cu` (Teschner et al. 2003 style, Tang et al. 2018
*PSCC* cited in the docs):
- quantise positions to grid cells, hash cells with large primes
  (`(x·92837111) ^ (y·689287499) ^ (z·283923481)`, commented *"fantasy function"*);
- radix-sort particles by cell hash;
- find each cell's start and end in the sorted array (shared memory compare of neighbouring
  keys);
- for each particle, scan the 27 neighbouring cells and cache up to `MAX_NEIGHBOR_SIZE`
  neighbours;
- **ignore pairs that were already close in the rest shape** (otherwise neighbouring vertices
  of the same triangle would "collide" all the time).
- **Craft**: choosing cell size relative to particle size (`HASH_CELL_SIZE`,
  `PARTICLE_DIAMETER`), table size, hash collisions, and knowing when a uniform grid beats a
  BVH (uniformly sized particles) and when it doesn't (triangles of very different sizes).

### 6.4 Narrow phase: discrete collision detection (DCD)
- **Vertex–face** (VF) and **edge–edge** (EE) proximity at one instant: closest points, signed
  distance, normal and barycentric weights, compared to a thickness
  (`PBDCollision.cu`, `PBDRepulsion.cu`, `ImminentRepulsionHelper.cu`).
- Determining from which side a vertex enters a face (the sign of the normal), using the
  position at the start of the step: the docs' "Obstacle-Cloth Collision" page explains the
  cases.

### 6.5 Narrow phase: continuous collision detection (CCD)
- **Vertex–face and edge–edge CCD by coplanarity** (Provot 1997, Bridson et al. 2002): assume
  linear motion of the four vertices during the step; they are coplanar when the triple product
  of three relative vectors vanishes, which is a **cubic polynomial in time t**. Solve it
  (L2.5), keep roots in [0, 1], then check at that instant that the points really overlap
  (`CheckImpact` in `ImpactHelper.cu`). This gives the **time of impact** (ToI) used to sort
  impacts.
- **Ray-cast CCD** in Swift mode: cast the segment from the start to the end position of each
  cloth vertex against the obstacle's triangles (`GenerateVFCCD_Kernel`, BVH segment query).
- The known weakness: floating point root finders can miss impacts (false negatives),
  discussed in the docs with Wang et al. 2021; the mitigation is double precision.
- **Craft**: CCD is a niche speciality; robust CCD (exact arithmetic, inclusion-based methods,
  conservative advancement) is an active research topic.

### 6.6 Culling the narrow phase
- **Representative triangles** (L3.4) and **orphan sets** (Tang et al. 2008): remove duplicate
  VF/EE tests between adjacent triangles.
- AABB pre-tests on each candidate VF/EE pair before solving the cubic
  (`ComputeBounds(true).Overlap(...)`).
- Skipping pairs that share a vertex (a triangle never collides with its own vertices).

### 6.7 Analytic colliders (signed distance functions)
- `physics/sdf/SDFCollider.cuh`: closed-form signed distances for a **sphere**, a **plane**
  (ground) and an **oriented box** with **rounded corners** to *"avoid particle vibration"*,
  evaluated in the collider's local frame with its current and previous transforms (to move
  cloth along with moving colliders). SDFs are the simplest collision representation and the
  easiest to make robust.

---

## L7. Numerical optimisation

A layer of its own because Quality mode's collision handling, the hardest part of XRTailor, is
literally "solve a constrained optimisation problem on the GPU". The docs' "Impact Zone
Optimization" page is a short course on it.

### 7.1 Constrained optimisation
- Minimise the mass-weighted displacement from the colliding state, subject to one inequality
  per impact (the VF or EE pair must be separated along its normal by at least the thickness).
- Vocabulary: objective, feasible set, inequality constraints, Lagrange multipliers, KKT
  conditions, slack variables.

### 7.2 Augmented Lagrangian method
- Turn the constrained problem into a sequence of unconstrained ones by adding λᵀc + (μ/2)‖c‖²
  to the objective, update λ ← λ + μ c between solves, increase μ until the constraints hold
  (`Optimizer.cu`, `ParallelOptimizer.cu`, following ARCSim's formulation with
  c̃ = max(c + λ/μ, 0)).
- **Craft**: choosing penalty schedules, stopping criteria, and avoiding ill-conditioning when
  μ grows.

### 7.3 Descent methods and line search
- **Gradient descent** for the inner unconstrained problem (Newton's method and non-linear
  conjugate gradient are discussed as alternatives).
- **Backtracking line search** with the **Armijo sufficient decrease condition**; the docs also
  explain the curvature condition and the **Wolfe conditions**.
- Implemented in parallel: objective and gradient per node, sums with reductions (L1.4),
  per-zone step sizes.

### 7.4 Partitioning the problem: independent impact zones
- An **impact zone** is a set of vertices connected through impacts (Provot 1997, Bridson et al.
  2002, ARCSim, I-Cloth): zones don't interact and can be solved separately.
- `impact_zone/Entry.cu` sorts impacts by time of impact and repeatedly selects
  **independent impacts** (impacts sharing no vertex, keeping the earliest per vertex with
  `reduce_by_key` + `minimum`), `ImpactZoneHelper.cu` grows zones by **flood fill** over the
  mesh adjacency, then zones are merged as they grow over successive passes.
- `ParallelImpactZoneOptimizer`/`ParallelOptimizer` solve **all zones at once**, one CUDA block
  per zone chunk, with **shared-memory reductions** for per-zone objectives and gradient norms
  (the "GPU nonlinear impact zone solver" of I-Cloth, Tang et al. 2018).
- **Craft**: decomposing a global problem into independent subproblems, and load balancing on
  the GPU when zones have very different sizes.

---

## L8. Collision response

What to *do* once contacts are known. In cloth simulation this is where most of the engineering
effort (and most of the bugs) live. XRTailor combines several strategies, each from a different
school.

### 8.1 Contact as PBD constraints (Swift mode)
- Generate VF DCD, VF CCD and EE DCD contacts against the obstacle BVH, then project them as
  inequality constraints inside the solver loop (`pbd_collision/PBDCollision.cu`), with the
  docs' unified formula C = sign·(q − p₁)·n − h ≥ 0 and the barycentric weight formulas for EE.
- Cheap, robust enough for real time, but thickness is hard to control and fast motions can tunnel.

### 8.2 Particle-based self-collision (Swift mode)
- Every cloth vertex is a sphere of diameter `PARTICLE_DIAMETER × edge length`; neighbours from
  the spatial hash push each other apart with Jacobi averaging and friction
  (`CollideParticles_Kernel`). The *Vivace*/*Unified particle physics* approach.
- Limitation noted in the docs: holes between particles let thin features pass through each other.

### 8.3 SDF collision response
- Push particles out along the SDF gradient by the penetration depth, with friction, for the
  ground and analytic shapes (L6.7).

### 8.4 Repulsion (Quality mode, before impact zones)
- **Imminent repulsion**: for VF/EE pairs closer than a thickness *now*, apply impulses that
  prevent them from colliding in the near future (`repulsion/ImminentRepulsion.cu`, quadrature
  points, impulses averaged per vertex, velocity update).
- **PBD repulsion**: check proximity between the current and the advanced position and add
  hard constraints when contact exists (`PBDRepulsion.cu`, pairs refreshed every 10 iterations).
- Purpose, as the docs say: *"the repulsion step dramatically reduces the number of collisions,
  making the impact zone optimization tractable"*. This layering (cheap soft response first,
  expensive exact response for what's left) comes from Bridson et al. 2002.

### 8.5 Impact zone optimisation (Quality mode)
- CCD (L6.5) → independent impacts and zones (L7.4) → augmented Lagrangian solve per zone
  (L7.2, L7.3) → collision-free positions, run once per substep
  (`ImpactZoneOptimization::CollisionStep`). Handles layered garments with controlled thickness.

### 8.6 Untangling: intersection contour minimisation (ICM)
- Collision handling assumes the cloth starts without interpenetrations; when it doesn't (bad
  initial draping, body shape changes), you need **untangling**.
- `physics/icm/IntersectionContourMinimization.cu` (Volino & Magnenat-Thalmann 2006, with the
  refined gradient of Ye & Zhao 2012): find **edge–face intersections**, compute a gradient
  that shortens the **intersection contour** (the curve where two surface parts cross), and
  apply it as impulses until no intersection is left (up to 100 iterations, BVH refreshed every
  5).
- **Global intersection analysis (GIA)** (`GlobalIntersectionAnalysis.cu`, Baraff, Witkin &
  Kass 2003 *"Untangling cloth"*): flood-fill the intersection curves into **islands**, decide
  globally which side of each island should move, so the local gradients all push consistently.
- **Craft**: a deep, niche speciality of cloth simulation; few engineers outside VFX and
  garment-CAD companies know it.

### 8.7 Predictive contacts
- Contact constraints created **before** the contact happens: for each nearby VV, VF or EE pair,
  the distance it could close during the step (from current velocities) is turned into an
  inequality constraint, so fast motion can't tunnel between two collision checks (Lewin,
  GDC 2018). A game-engine technique that trades a little extra contact work for robustness at
  large time steps. Code: `physics/predictive_contact/Solver.cu`.

### 8.8 Mouse interaction as a constraint
- `runtime/input/MouseGrabber.hpp`: casting a ray from the camera through the mouse cursor,
  picking the closest cloth vertex to the ray, setting its inverse mass to 0 and moving it with
  the mouse (with velocity set from the displacement), then restoring its mass on release.
  The classic way physics engines let you "grab" an object.

---

## L9. Digital humans and character animation

The bodies that wear the garments. A whole field (computer animation, 3D human modelling) on
its own, which XRTailor uses as an input layer.

### 9.1 Parametric body models: SMPL, SMPL-H, SMPL-X
- The SMPL family (Loper et al. 2015; SMPL-H adds MANO hands; SMPL-X adds hands and face):
  a template mesh deformed by
  - **shape blend shapes** (β, ~10–16 coefficients from PCA over body scans),
  - **pose blend shapes** (corrective offsets driven by joint rotations; *"the most expensive
    operation"* says the code),
  - a **joint regressor** (a sparse matrix from vertices to joint positions, stored in **CSR**
    format, with a TODO to try the ELL format),
  - **linear blend skinning** over a **kinematic tree** of joints with axis-angle rotations,
  - for hands, **PCA hand pose** components.
- XRTailor embeds a modified copy of **smplxpp** (`runtime/rag_doll/smpl/`, Eigen + CUDA):
  `joint_regressor` and `lbs` kernels on the GPU, global joint transforms computed on the CPU:
  composing transforms down the kinematic tree is sequential along each chain (a child needs its
  parent's transform), so with ~50 joints it is cheaper on the CPU than as a GPU kernel, while
  per-vertex blend shapes and skinning are massively parallel.
- Loading model weights from `.npz` files (`SMPL_FEMALE.npz`, …) with cnpy; licensing of the
  SMPL models (they must be downloaded separately under their own licence).
- **Craft**: statistical shape modelling (PCA), skinning, the conventions of the SMPL ecosystem
  (joint order, gender models, neutral models, betas count).

### 9.2 Motion capture data: AMASS
- AMASS sequences (`.npz` with `trans`, `poses` (#frames × 156), `betas`, `mocap_framerate`,
  `gender`, `dmpls`), documented in `sequence.cpp`. The example
  `examples/smpl/0018_DanceTurns001_poses.npz` is an AMASS dance.
- **Frame rate resampling**: the mocap rate must be at least the target rate, and frames are
  skipped by an integer step (`frame_step_size = mocap / target`).
- **Craft**: working with mocap data (coordinate conventions, root translation, foot sliding,
  retargeting, cleaning), a profession of its own in animation studios.

### 9.3 Skeletal animation in glTF
- `runtime/rag_doll/gltf/`: reading the skin (joints, **inverse bind matrices**), the node
  hierarchy, and animations (**channels** targeting translation/rotation/scale, **samplers**
  with times and interpolation modes); interpolating keyframes with **lerp** for translation
  and scale and **slerp** for rotations (`GLTFLoader.cu`); computing local and world joint
  matrices (`JointInfo.cu`); **GPU skinning** with up to 8 influences per vertex (two sets of
  4 joints and 4 weights, `JOINTS_0/1`, `WEIGHTS_0/1`, in `GLTFHelper.cu`).
- **Craft**: the glTF 2.0 specification, skeleton hierarchies, bind poses, and the classic
  skinning artefacts ("candy wrapper" of LBS, which dual quaternion skinning avoids).

### 9.4 Making garments follow the body: skinning transfer
- **Canonical space**: garments are modelled once on the body in T-pose (θ = 0, β = 0), the
  "template". For each garment vertex, the nearest point on the body (barycentric coordinates
  on a body triangle, found with a BVH nearest query) is stored in `SkinParam`.
- The body's **skinning weights and blend shapes are transferred** to the garment by barycentric
  interpolation (`EmbedBarycentricSkinningWeightsIntoCloth`,
  `EmbedBarycentricBlendShapesIntoCloth`), so the garment can be posed and reshaped like the
  body. This gives the initial state of the simulation, and the binding constraints (L4.2) use
  the same correspondence.
- **"Fully automatic" dressing**: the body is moved from the canonical rest pose to the first
  frame of the motion over `NUM_LERPED_FRAMES` frames, so the cloth is dragged along physically
  instead of being placed by an animator; plus the pre-simulation frames (L5.7).
- **Craft**: this "garment over parametric body" pipeline is the basis of research datasets and
  of learned garment models (e.g. TailorNet, SNUG, HOOD); generating such data is what XRTailor
  is built for.

### 9.5 Rag dolls and obstacles in general
- The `universal` pipeline accepts any OBJ obstacles and cloths with transforms and pinned
  vertices (`examples/universal/`): the generic "cloth falling on objects" setup.

---

## L10. Engine architecture, rendering and tooling

What turns a solver into an application. Close to game engine programming.

### 10.1 Game engine architecture
- **Actor / component model** (Unity-like): `runtime/scene/Actor.hpp`, `Component.hpp`,
  `Transform.hpp`, components such as `MeshRenderer`, `Collider`, `ClothSolverBase`,
  `WatchDog`; `GameInstance::FindComponents<T>()` to query them.
- **Life cycle hooks**: `Start`, `Update` (per rendered frame), `FixedUpdate` (per physics
  step), `OnDestroy`.
- **The game loop** (`GameInstance::MainLoop`): input, clear, update, fixed updates when the
  fixed timer elapses, render, GUI, swap buffers. Separating simulation time from rendering time
  is the core idea (Glenn Fiedler's "Fix your timestep"): an accumulator collects real elapsed
  time and runs as many fixed steps as fit, carrying the remainder over (and optionally
  interpolating the rendered state between the last two steps).
- **Events/callbacks** (`utils/Callback.hpp`: `on_mouse_move.Invoke`, registration of lambdas).
- **Engine-wide state** (`core/Global.hpp`: `Global::sim_params`, `Global::game`,
  `Global::engine`): deciding what is global (configuration, services) and what belongs to
  components is a recurring engine design question.
- **Pipelines as a class hierarchy**: `ClothSolverBase` with `SMPL`, `GLTF` and `Universal`
  specialisations; the SMPL one is a template over `ModelConfig` and `SequenceConfig` (SMPL vs
  SMPL-H vs SMPL-X known at compile time).
- **Engine reset** (`R` key), **step mode** (`N` key), pause, **watchdog** that exits the
  process with a code when all requested exports are written (`scene/WatchDog.hpp`), and
  **exit codes** (`TAILOR_EXIT::…`) for scripted batch runs.

### 10.2 Real-time rendering with OpenGL
- **OpenGL 3.3 core profile** through **GLFW** (window, context, input) and **GLAD** (function
  loader), 4× **MSAA**, vsync (`glfwSwapInterval(1)`) (`runtime/engine/Engine.cpp`).
- Vertex/fragment/geometry **shaders** compiled and linked at run time
  (`resources/Material.hpp`, shader files loaded from a shader directory, `Resource.hpp`),
  uniforms via `MaterialProperty`, textures loaded with **stb_image**.
- **Shadow mapping** (`rendering/RenderPipeline.hpp`): a depth-only framebuffer (1024×1024
  depth texture), a light-space matrix (orthographic for directional lights, perspective for
  spot lights), **front-face culling during the shadow pass** to reduce shadow acne, then the
  main pass sampling the depth map.
- **Debug rendering**: line, point, arrow and AABB renderers (`LineRenderer`, `PointRenderer`,
  `ArrowRenderer`, `AABBRenderer`, `ParticleGeometryRenderer`) used in `DEBUG_MODE` to draw BVH
  boxes, contact pairs, proximities, intersection contours, gradients.
- Wireframe toggle (`glPolygonMode`), camera and player controller
  (`input/PlayerController.hpp`), lights (`rendering/Light.hpp`).
- **Craft**: graphics programming (pipelines, buffers, shaders, framebuffers, shadow
  techniques), a classic career path of its own.

### 10.3 Developer UI with Dear ImGui
- `runtime/gui/GUI.cpp`: immediate-mode GUI panels with **timing tables** (per-label last and
  average GPU time and percentage), statistics (render frame rate, physics frame count, CPU/GPU
  time, number of particles), tooltips, debug messages; layout persisted in `imgui.ini`;
  `H` hides the GUI.

### 10.4 Observability: logging, profiling, progress
- **spdlog** logging with levels TRACE…ERROR configured from the engine config, to console and
  log files (`utils/Logger.hpp`, `LOG_TRACE/DEBUG/INFO/WARN/ERROR` macros with `fmt` syntax).
- **Profiling with named GPU timers** (L1.6), and `-lineinfo` builds for NVIDIA Nsight
  Systems/Compute (the natural next tools for this code).
- **Console progress bars** for pre-simulation and simulation, with the simulation speed in fps.

### 10.5 Visual debugging of numerical code
- A specific craft for simulation developers: when the result "looks wrong", draw the internal
  state (boxes, contact normals, impact zones coloured by zone, intersection contours, untangling
  gradients). The many commented `Debug::Draw…` calls and `#ifdef …_DEBUG` blocks show this
  workflow. Pairs well with stepping frame by frame (`N` key) and logging per-kernel values.

---

## L11. Data interchange formats

The "API layer" between XRTailor and the rest of the pipeline (design tools, ML training code,
DCC tools like Blender, Maya, Houdini).

| format | library | used for | file |
|---|---|---|---|
| **OBJ** | own parser (`utils/ObjUtils.cpp`), vcglib | garment templates, universal obstacles, OBJ sequence export | `ObjSequenceExporter.cpp` |
| **glTF 2.0 / GLB** | tinygltf (+ nlohmann json, stb_image) | characters with skeleton and animation (`examples/gltf/jqr_dance.glb`) | `rag_doll/gltf/` |
| **NPZ** (zipped NumPy arrays) | cnpy + zlib | SMPL model weights, AMASS motion sequences | `rag_doll/smpl/util_cnpy.hpp` |
| **Alembic** (Ogawa backend) | Alembic + Imath | animated mesh caches for DCC tools (`OArchive`, `OPolyMesh`, face counts/indices, face-varying normals, time sampling) | `AlembicExporter.cpp` |
| **JSON** | jsoncpp | engine config, simulation config, per-garment config (style, mass, binding, attachments) | `config/*Parser.cpp` |
| text masks | — | which body triangles enter the BVH (`SMPLH_mask.txt`) | assets |
| images | stb_image | textures | `Resource.hpp` |

Skills involved:
- Knowing each format's model: OBJ's separate index streams for positions/UVs/normals (hence
  "wedge" texture coordinates and seam duplication), glTF's buffers/bufferViews/accessors and
  node hierarchy, Alembic's archive/object/schema/sample hierarchy and time sampling, NPZ as a
  zip of `.npy` arrays with dtype and shape headers (`AssertShape` checks).
- **Configuration design**: the JSON schema of engine and simulation configs with required and
  optional fields and defaults (documented as tables in `docs/…/simulation_config_example.md`),
  parsed with validation and explicit error exit codes.
- Command line design with **cxxopts** (`--simulation_config`, `--engine_config`, `--help`).

---

## L12. Garment asset authoring

A craft that happens **outside the code** but without which nothing works, documented in
`docs/en/source/common/preparing_your_own_asset.md`. In the web analogy, this is like content
production for a CMS: a different job with different tools.

### 12.1 Pattern making and virtual draping
- **Marvelous Designer** (version 10): importing the T-pose mannequin with the right scale
  (metres) and axis conversion, disabling ground collision, drawing **sewing patterns** (2D
  panels), positioning them around the avatar, **stitching sewing lines**, draping by
  simulation, exporting OBJ with weld and thin options.
- Separate templates per body model and gender (SMPL and SMPL-H share them, SMPL-X needs its
  own because its T-pose differs).
- **Craft**: real-world pattern making (a tailoring skill) applied in 3D software; fashion
  technical designers do this professionally.

### 12.2 UV layout
- **RizomUV / Unfold3D**: fixing overlapping UV islands and non-uniform scaling, normalising to
  [0, 1] ("Pack Translate"), arranging islands. UV islands then double as *pattern pieces* for
  the `UV_ISLAND` binding mode.

### 12.3 Annotating simulation metadata
- **MeshLab**: picking marker vertices interactively and noting their indices, exporting with
  normals and wedge texture coordinates.
- Writing the garment JSON: `STYLE` with the `{PART}_{TYPE}_{GENDER}` naming convention,
  `MASS`, `ATTACHED_INDICES` (the LRA anchor), `BINDING` per mode (`UV_ISLAND`, `NEIGHBOR`,
  `BOUNDARY`, `NONMANIFOLD_EDGES`) with per-marker stiffness and distance.
- **Craft**: knowing where a garment needs help (fast-moving sleeves, underarms, waistbands),
  which is simulation know-how expressed as data, plus asset hygiene (naming, folder layout
  `Assets/Garment/<BODY_MODEL>/{Template,Config}`).

---

## L13. Operations: running simulation as a data factory

The "production" layer: XRTailor's stated purpose is *large-scale synthetic data generation*,
"simulation as a service".

- **Headless runs**: `HEADLESS_SIMULATION` hides the GLFW window, but OpenGL still needs a
  context, so remote servers need a **virtual display** (X server on the NVIDIA GPU, the docs
  link a "Remote OpenGL setup without X" guide, then `DISPLAY=:0 ./XRTailor …`). Alternatives a
  specialist would consider: EGL for windowless contexts, Xvfb + VirtualGL.
- **Containerised GPU workloads**: Docker with the NVIDIA runtime, CUDA + OpenGL base images.
- **Batch orchestration**: one process per (body, motion, garment) configuration, the process
  exits by itself when exports are done (watchdog) with meaningful exit codes, so a scheduler
  can run thousands of jobs and retry failures.
- **Throughput tuning**: Swift vs Quality mode, substeps/iterations, collision passes, frame rate
  resampling of mocap, which outputs to record (`RECORD_OBSTACLE`, `RECORD_CLOTH`), Alembic vs
  OBJ sequences (one file vs thousands of files).
- **Reproducibility**: seeds for the graph colouring, pinned dependency versions, exact configs
  saved with the data; non-determinism from floating point atomics (L1.3) as the residual risk.
- **Dataset design for machine learning**: choosing the distribution of body shapes, motions,
  garments and materials; checking quality (interpenetrations, explosions); this is the job of
  the people who consume XRTailor's output.

---

## Cross-cutting crafts

### Research literacy
XRTailor is an *implementation of the literature*. The docs cite about 25 papers, and reading
them is the main skill for working on the code. A reading map from feature to paper:

| feature | paper |
|---|---|
| implicit integration baseline | Baraff & Witkin 1998, *Large steps in cloth simulation* |
| PBD, contact constraints | Müller et al. 2007, *Position based dynamics* |
| XPBD | Macklin, Müller & Chentanez 2016 |
| small steps | Macklin et al. 2019, *Small steps in physics simulation* |
| long range attachments | Kim, Chentanez & Müller-Fischer 2012 |
| FEM in PBD | Bender et al. 2014, *Position-based simulation of continuous materials* |
| Jacobi particles | Macklin et al. 2014, *Unified particle physics for real-time applications* |
| graph colouring Gauss-Seidel | Fratarcangeli, Tibaldo & Pellacini 2016, *Vivace* |
| Chebyshev acceleration | Wang 2015 |
| LBVH | Karras 2012 |
| spatial hashing self-collision | Tang et al. 2018, *PSCC* |
| stackless BVH | Damkjær 2007 |
| primitive tests | Ericson 2004, *Real-Time Collision Detection* (book) |
| coplanarity CCD | Provot 1997 |
| CCD robustness | Wang et al. 2021, *A large-scale benchmark … for CCD* |
| representative triangles | Curtis, Tamstorf & Manocha 2008 |
| orphan sets | Tang et al. 2008 |
| impact zones, repulsion | Bridson, Fedkiw & Anderson 2002 |
| ARCSim | Narain, Samii & O'Brien 2012 |
| GPU impact zones | Tang et al. 2018, *I-Cloth* |
| optimisation | Nocedal & Wright, *Numerical Optimization* (book) |
| descent methods on GPU | Wang & Yang 2016 |
| predictive contacts | Lewin, GDC 2018 |
| untangling, GIA | Baraff, Witkin & Kass 2003, *Untangling cloth* |
| ICM | Volino & Magnenat-Thalmann 2006; Ye & Zhao 2012 |
| isometric bending (in code, not cited) | Bergou et al. 2006, *A quadratic bending model for inextensible surfaces* |
| SMPL (in code) | Loper et al. 2015; SMPL-X: Pavlakos et al. 2019; AMASS: Mahmood et al. 2019 |

The craft is not only reading but **reproducing**: papers omit details, and turning a CPU
algorithm from a paper into a GPU kernel is often a contribution in itself.

### Documentation of mathematical software
- Sphinx with **MyST Markdown** (`myst_parser`, `dollarmath`, `amsmath`), `sphinx_book_theme`,
  published on **Read the Docs** (`.readthedocs.yaml`). The docs derive the methods with
  equations, which is the right style for this kind of software.
- `docs/licenses/`: tracking third-party licences (Apache-2.0 for XRTailor, various for the
  dependencies, separate non-commercial licences for SMPL models). License compliance is a real
  craft when shipping binaries and datasets.

### Code style and static analysis
- `.clang-format` and `scripts/run_clang_format.sh`; `.clang-tidy` enabling `readability-*`,
  `modernize-*`, `google-*` checks with **warnings as errors** and naming rules (CamelCase
  types, `lower_case` variables, `trailing_` underscore for members, UPPER_CASE macros).
- `iwyu` (include-what-you-use) installed in the Docker image.

### Modern C++
- C++17, templates (pipelines templated on SMPL model configs, Thrust functors, templated
  reductions on block size), smart pointers (`std::shared_ptr` everywhere), RAII scoped timers,
  `std::filesystem`, lambdas as callbacks, `__host__ __device__` functions shared between CPU
  and GPU (the CUDA-specific craft of writing code that compiles for both).

### Testing numerical software
- A craft of its own, different from testing business code because results are approximate and
  failures are often "it looks wrong" rather than an exception. Techniques:
  - **finite-difference gradient checks**: compare a hand-derived constraint or energy gradient
    with (f(x + h·e) − f(x − h·e)) / 2h along random directions;
  - **brute-force oracles**: check a BVH or spatial hash against the O(n²) all-pairs test, a
    closest-point routine against dense sampling;
  - **invariants**: energy and momentum behaviour, no NaNs, no interpenetration after the
    collision step, constraint residuals decreasing with iterations;
  - **convergence and stability studies**: vary the time step, substeps and iterations;
  - **regression tests on reference simulations** with tolerances (bitwise equality is
    unrealistic with floating point atomics);
  - **benchmarks** of standard scenes (a cloth falling on a sphere, a flag, a twisting cylinder)
    and of the CCD benchmark of Wang et al. 2021.
- Build systems expose it as an option (`XRTAILOR_BUILD_TESTS`).

---

## The "crafts many people ignore" in this domain

In the spirit of "database rights are a craft many people ignore", these are the specialised
skills of this domain that are easy to skip or delegate, and that each reward specialists:

1. **Graph colouring for parallel solvers**: many GPU solvers just use Jacobi with averaging and
   accept the slower convergence. Doing parallel Gauss-Seidel properly needs a colouring step,
   with its own algorithms and quality measures (number of colours, balance between colours).
2. **Continuous collision detection robustness**: most implementations use the textbook cubic
   solver and never measure their false negatives. Knowing the failure cases (and when double
   precision or exact methods are needed) is rare.
3. **Untangling**: most simulators assume a clean initial state; recovering from
   interpenetrations (ICM, GIA) is a niche that only cloth specialists know.
4. **Stackless BVH traversal and Morton-code BVH construction**: many people use a library or a
   CPU BVH; building and traversing BVHs efficiently on the GPU is a speciality.
5. **Material modelling for anisotropic fabric**: many simulators only have "stretch stiffness"
   and "bend stiffness". Orthotropic FEM with Poisson ratios, and getting real fabric parameters
   into it, is a craft shared with textile engineering.
6. **Skinning transfer from body to garment**: building the correspondence between garment and
   parametric body, transferring weights and blend shapes, and handling the cases where the
   nearest body point is wrong (between the legs of a skirt, under the arms).
7. **Asset annotation**: choosing binding regions and LRA anchors is simulation knowledge that
   lives in JSON files, not in code; few people document it as well as the asset guide does.
8. **Visual debugging of simulations**: drawing the solver's internal state instead of staring
   at numbers.
9. **GPU profiling with GPU timers**, not CPU clocks, and knowing where `cudaDeviceSynchronize`
   hides costs.
10. **Headless OpenGL on servers**: the step where many "it works on my workstation" projects
    fail when moved to a cluster.
11. **Determinism and reproducibility** of GPU simulations used as datasets.
12. **Testing numerical code** (finite-difference gradient checks, brute-force oracles,
    regression simulations), often skipped in research code bases.

---

## Where to look in the code, by craft

| craft | files |
|---|---|
| main loops (both modes) | `src/pipeline/base/ClothSolverBase.cpp` |
| PBD primitives (predict, finalize, Jacobi deltas, particle collisions, friction) | `src/physics/ClothSolverHelper.cu` |
| XPBD stretch and bending | `src/physics/dynamics/BasicSolverHelper.cu` |
| FEM strain, isometric bending | `src/physics/dynamics/FEMHelper.cu` |
| long range attachments, binding | `src/physics/dynamics/LongRangeAttachments.cu`, `BindingConstraint.cu` |
| graph colouring | `src/physics/graph_coloring/Base.cu`, `impl/*.cu` |
| LBVH | `src/physics/broad_phase/lbvh/BVH.cu`, `BVHHelper.cu` |
| spatial hash | `src/physics/broad_phase/spatial_hash/SpatialHashGPU.cu` |
| primitive tests, root finding | `src/math/BasicPrimitiveTests.cu`, `src/math/MathFunctions.cu` |
| PBD collisions (Swift) | `src/physics/pbd_collision/PBDCollision.cu` |
| SDF colliders | `include/xrtailor/physics/sdf/SDFCollider.cuh` |
| repulsion | `src/physics/repulsion/*.cu` |
| impact zones and optimisation | `src/physics/impact_zone/*.cu` |
| untangling | `src/physics/icm/*.cu` |
| predictive contacts | `src/physics/predictive_contact/Solver.cu` |
| representative triangles | `src/physics/representative_triangle/RTriangle.cu` |
| mesh processing, binding modes | `src/runtime/mesh/Mesh.cpp`, `include/xrtailor/runtime/mesh/*.hpp` |
| geodesics | `src/utils/Geodesic.cpp` |
| SMPL body, AMASS sequences | `src/runtime/rag_doll/smpl/*`, `include/xrtailor/runtime/rag_doll/smpl/*` |
| glTF skeleton and skinning | `src/runtime/rag_doll/gltf/*.cu` |
| skinning transfer to garments | `src/pipeline/impl/smpl/ClothSolver.cpp`, `src/physics/ClothSolverHelper.cu` |
| CUDA–OpenGL interop, GPU mesh | `src/physics/PhysicsMesh.cu`, `src/memory/*` |
| engine, game loop | `src/runtime/engine/*.cpp`, `include/xrtailor/runtime/scene/*` |
| rendering | `include/xrtailor/runtime/rendering/*`, `include/xrtailor/runtime/resources/*` |
| GUI, timers, logging | `src/runtime/gui/GUI.cpp`, `include/xrtailor/utils/Timer.hpp`, `Logger.hpp` |
| export | `src/runtime/export/*.cpp` |
| configs | `src/config/*.cpp`, `docs/en/source/getting_started/*config_example.md` |
| build and dependencies | `CMakeLists.txt`, `scripts/build_dependencies.*`, `Dockerfile`, `tools/pack_dependency.py` |
| theory | `docs/en/source/getting_started/technical_brief.md`, `common/mass_spring_system.md`, `quality_mode/impact_zone_optimization.md`, `swift_mode/obstacle_cloth_collision.md` |

---

## A possible learning order

If the goal is to understand XRTailor layer by layer, the dependencies between crafts suggest:

1. **Vectors, barycentric coordinates, primitive tests** (L2): Ericson's book, chapters on
   closest points and intersection tests.
2. **PBD and XPBD** (L4.2, L5.1–5.3): the PBD and XPBD papers, Matthias Müller's "Ten Minute
   Physics" videos, then the docs' "Mass–Spring System" page and `SolveStretch_Kernel`.
3. **CUDA basics and parallel primitives** (L1): kernels, memory, atomics, scan/sort/reduce with
   Thrust; then read `SpatialHashGPU.cu`, a short and complete example.
4. **Broad phase** (L6.1–6.3): Karras's LBVH paper and NVIDIA's blog posts on it, then `BVH.cu`.
5. **Graph colouring and parallel Gauss-Seidel** (L5.4–5.5): the *Vivace* paper, then
   `graph_coloring/Base.cu`.
6. **Swift mode collisions** (L8.1–8.3): the docs' "Obstacle-Cloth Collision" page,
   `PBDCollision.cu`.
7. **Continuum mechanics for cloth** (L4.3): strain, stress, St Venant–Kirchhoff; Bender et al.
   2014; Bergou et al. 2006; then `FEMHelper.cu`.
8. **CCD and impact zones** (L6.5, L7, L8.4–8.5): Bridson et al. 2002, Nocedal & Wright
   chapters on line search and augmented Lagrangian, I-Cloth, then the docs' "Impact Zone
   Optimization" page and `impact_zone/`.
9. **Untangling** (L8.6): Baraff, Witkin & Kass 2003; Volino & Magnenat-Thalmann 2006.
10. **SMPL and skinning** (L9): the SMPL paper, smplxpp, then the SMPL pipeline.
11. **Engine, rendering, I/O, operations** (L10, L11, L13) as needed.

---

## Plan: adding these crafts to the flashcards tree

The crafts above become decks in the flashcards tree (`data/flashcards.db`), added in **16
numbered batches**. Each batch is one coherent subtree of 3 to 5 decks (about 30 to 50 cards),
small enough to write, check and review in one session. The batches are ordered so that every
link points to a deck created in the same or an earlier batch.

The cards are about **the crafts in general**. XRTailor only shows where each technique is used;
cards don't ask about XRTailor itself, except in the "landmark papers" deck where the papers are
the subject.

### Target shape of the tree

The tree today (2026-12-19): the root `Flashcards` (id 1) has three children: the deck *Allegro
Common Lisp essentials* (id 2), the category *Docker* (id 3, 2 decks) and the category *Textile
crafts* (id 6, 4 categories). The plan adds two subjects at the root and groups the existing
software content under a new category:

```
Flashcards
├── Software development                    (new in batch 1: groups ids 2 and 3)
│   ├── Allegro Common Lisp essentials      (existing deck, id 2)
│   ├── Docker                              (existing, id 3)  + 1 deck in batch 2
│   ├── GPU programming                     (batch 1)
│   ├── Building native software            (batch 2)
│   └── Quality of scientific software      (batch 3)
├── Textile crafts                          (existing, id 6)
│   ├── Sewing, Knitting, Other textile crafts, Vocabulaire …   (existing)
│   └── Digital garment making              (batch 16)
├── Numerical methods                       (batches 4–5)
│   ├── Floating point arithmetic
│   ├── Root finding
│   ├── Iterative solvers
│   ├── Time integration
│   └── Numerical optimisation              (category, 2 decks)
└── Computer graphics and simulation        (batches 6–15)
    ├── Geometry                            (batches 6–7)
    │   ├── Computational geometry          (category, 4 decks)
    │   └── Geometry processing             (category, 3 decks)
    ├── Collision detection                 (batches 8–9)
    │   ├── Broad phase                     (category, 3 decks)
    │   ├── Narrow phase                    (category, 2 decks)
    │   └── Signed distance functions
    ├── Physics-based animation             (batches 10–12)
    │   ├── Position-based dynamics         (category, 3 decks)
    │   ├── Cloth mechanics                 (category, 3 decks)
    │   ├── Cloth collision handling        (category, 4 decks)
    │   └── Landmark papers in cloth simulation
    ├── Character animation                 (batch 13, 5 decks)
    └── Graphics software                   (batches 14–15)
        ├── Rendering                       (category, 3 decks)
        ├── Game engine architecture
        ├── Developer tools for simulation
        ├── 3D data formats
        └── Synthetic data generation at scale
```

Every category stays within 5 children: the root ends with 4, *Software development* with 5,
*Computer graphics and simulation* with 5, *Textile crafts* with 5. In total, 55 new decks
(about 550 cards).

### How each batch is run

1. Follow the mandatory workflow of `CLAUDE.md` ("Adding flashcards"): candidate tags checked
   against `fc_list_tags`, search for existing decks, then create. The tags listed below are
   proposals; reuse existing tags where they fit.
2. `fc_snapshot` before any restructuring (only batch 1 restructures: the split of the root).
3. Create the categories, then each deck with its tags and cards in one `fc_create_node` call,
   following `writing_style.md`: one fact per card, short answer first, explanation for the why,
   cards from basic to advanced, about 10 per deck.
4. Add the links listed for the batch (with a `note`).
5. `fc_check`: no problem, no warning on the new nodes.
6. Report every node created with its full path and id; the user reviews before the next batch.

The cards are written from general knowledge and this document, without web searches. A fact I
am not sure of is left out and reported, not guessed. The card topics below are a starting
point: the exact cards are decided when writing the deck (merging, splitting or replacing topics
to get one clear fact per card).

---

### Batch 1. GPU programming

- **Restructuring**: `fc_snapshot`, then `fc_split_node` on the root (id 1) with one group
  *Software development* holding ids 2 and 3. The root goes from 3 to 2 children.
- **New category**: *Software development > GPU programming* (description: programming GPUs with
  CUDA, from the execution model to parallel algorithms).
- **Source sections**: L1 (1.1–1.6, 1.9), L5.5.
- **Decks**:
  1. **CUDA execution model**: kernels and `__global__`/`__device__`/`__host__`; threads, blocks
     and grids; computing a global index; the out-of-range guard; warps of 32 threads; choosing a
     block size; occupancy; SIMT and branch divergence; asynchronous kernel launches;
     one-thread-per-element design.
  2. **CUDA memory hierarchy and data layout**: global, shared, constant, local memory and
     registers; coalesced accesses; array of structures vs structure of arrays; shared memory and
     `__syncthreads`; bank conflicts; constant memory broadcast; device pointers vs indices;
     unified/managed memory; host–device copies.
  3. **Atomics, synchronisation and errors**: race conditions; `atomicAdd` on floats;
     building float min/max from `atomicCAS`; the "last thread to arrive" flag pattern;
     non-determinism of floating point atomics; `cudaDeviceSynchronize`; asynchronous error
     reporting and `cudaGetLastError`; timing with CUDA events; cuRAND per-thread generators.
  4. **Parallel primitives**: map, reduce, inclusive/exclusive scan; count-then-fill with a
     scan; stream compaction; segmented operations (`reduce_by_key`); radix sort and why it suits
     GPUs; sorting fewer bits; shared-memory tree reduction; warp shuffle reductions and the
     end of implicit warp synchrony (Volta); Thrust and CUB.
  5. **Parallel graph algorithms on the GPU**: why graph algorithms are irregular; graph
     colouring to run Gauss-Seidel in parallel; the constraint graph; randomised colouring with
     palettes and conflict resolution; "feed the hungry"; colour count and balance; connected
     components by label propagation; union–find with atomics; flood fill as a sequential
     baseline.
- **Tags**: `gpu-programming`, `cuda`, `parallel-computing`, plus per deck `memory-hierarchy`,
  `atomics`, `parallel-primitives`, `prefix-sum`, `graph-coloring`.
- **Links**: deck 5 → *Iterative solvers* is not created yet: that link is made in batch 4.

### Batch 2. Building native software

- **New category**: *Software development > Building native software* (C++ and CUDA builds,
  dependencies and distribution).
- **Source sections**: L0 (0.1–0.6).
- **Decks**:
  1. **Compiling CUDA code**: what nvcc does with host and device code; PTX vs SASS; compute
     capability and `-arch`/`CMAKE_CUDA_ARCHITECTURES`; JIT compilation of PTX at load time;
     separable compilation and device linking; `--use_fast_math` and what it changes;
     `--expt-extended-lambda`; `-lineinfo`; driver vs toolkit version compatibility.
  2. **CMake for C++ and CUDA projects**: targets and `target_*` commands; `enable_language(CUDA)`;
     generator expressions per language; build types; `configure_file`; precompiled headers;
     `find_package` and `CMAKE_PREFIX_PATH`; generators (Ninja, Visual Studio); out-of-source
     builds; `compile_commands.json`.
  3. **Managing C++ dependencies**: git submodules (add, update `--init --recursive`, pinned
     commits); vendoring single-header libraries; building dependencies into an install prefix;
     static vs shared libraries; header-only libraries; dependency order; ABI compatibility and
     the MSVC runtime (`/MD`); package managers (vcpkg, Conan) as the alternative.
  4. **Distributing native binaries**: shared library lookup on Linux; `ldd`; `rpath` and
     `$ORIGIN`; `LD_LIBRARY_PATH`; DLL search on Windows; libraries never to bundle (GPU driver,
     libGL, libc); glibc version and building on old distributions; release archives.
  5. In the existing *Docker* category: **Docker for GPU workloads**: the NVIDIA Container
     Toolkit; `--gpus`; CUDA base image flavours (base, runtime, devel); images with OpenGL;
     host driver vs container toolkit; package mirrors and proxies in builds.
- **Tags**: `cpp`, `build-systems`, `cmake`, `nvcc`, `dependencies`, `git-submodules`,
  `packaging`, `linux`, and `docker`, `containers`, `gpu` for the Docker deck.
- **Links**: *Compiling CUDA code* ↔ *CUDA execution model*; *Docker for GPU workloads* →
  *Docker essentials* (id 4); *Distributing native binaries* → *Docker for GPU workloads*.

### Batch 3. Quality of scientific software

- **New category**: *Software development > Quality of scientific software*.
- **Source sections**: cross-cutting crafts (testing, documentation, code style), L10.4–10.5.
- **Decks**:
  1. **Testing numerical software**: why bitwise equality fails; tolerances (absolute,
     relative); finite-difference gradient checks (central differences, step choice);
     brute-force oracles; invariants (energy, NaN checks, no interpenetration); convergence
     studies; regression tests on reference runs; standard benchmark scenes.
  2. **Debugging and profiling simulations**: visual debugging (drawing internal state);
     stepping frame by frame; printf in kernels; GPU timers vs CPU clocks; profilers (Nsight
     Systems for timelines, Nsight Compute for kernels); logging levels; reproducing with fixed
     seeds.
  3. **Code style, static analysis and documentation**: clang-format; clang-tidy checks and
     warnings as errors; naming conventions; include-what-you-use; Sphinx with MyST Markdown;
     maths in documentation; Read the Docs; tracking third-party licences.
- **Tags**: `software-quality`, `testing`, `numerical-software`, `debugging`, `profiling`,
  `static-analysis`, `documentation`.
- **Links**: *Debugging and profiling simulations* → *Atomics, synchronisation and errors*
  (CUDA events, error checking).

### Batch 4. Numerical methods: floating point, roots, iterative solvers

- **New category** at the root: *Numerical methods*.
- **Source sections**: L1.8, L2.5, L2.6, L5.4–5.6.
- **Decks**:
  1. **Floating point arithmetic**: IEEE 754 single and double formats; machine epsilon;
     rounding; catastrophic cancellation; non-associativity; absolute vs relative tolerances;
     NaN and infinity; denormals and flush-to-zero; FP64 throughput on consumer vs datacentre
     GPUs; mixed precision.
  2. **Root finding**: bisection; Newton's method and its convergence; the numerically stable
     quadratic formula; solving a cubic by bracketing roots between critical points; polishing
     with Newton; restricting roots to an interval; multiple roots; failure modes.
  3. **Iterative solvers**: Jacobi; Gauss-Seidel; convergence conditions (diagonal dominance,
     spectral radius); relaxation and SOR; under-relaxation for stability; multi-colour
     Gauss-Seidel; Chebyshev semi-iterative acceleration; Jacobi with averaging for constraint
     projection; conjugate gradient as the reference method.
- **Tags**: `numerical-methods`, `floating-point`, `ieee-754`, `root-finding`, `newton-method`,
  `iterative-solvers`, `gauss-seidel`, `jacobi-method`.
- **Links**: *Iterative solvers* ↔ *Parallel graph algorithms on the GPU* (graph colouring for
  parallel Gauss-Seidel); *Floating point arithmetic* → *Compiling CUDA code* (`--use_fast_math`).

### Batch 5. Numerical methods: time integration and optimisation

- **New category**: *Numerical methods > Numerical optimisation*.
- **Source sections**: L5.1, L7.1–7.3, the docs' "Mass–Spring System" and "Impact Zone
  Optimization" pages.
- **Decks**:
  1. *Numerical methods >* **Time integration**: initial value problems; explicit Euler;
     stability and stiffness; implicit Euler; semi-implicit (symplectic) Euler; Verlet;
     implicit Euler written as an optimisation problem; the Newton step and the Hessian; time
     step vs stability; sub-stepping.
  2. *Numerical optimisation >* **Constrained optimisation**: objective and constraints;
     equality vs inequality; Lagrange multipliers; KKT conditions; slack variables; penalty
     methods and ill-conditioning; augmented Lagrangian; multiplier update; the
     `max(c + λ/μ, 0)` form for inequalities.
  3. *Numerical optimisation >* **Descent methods and line search**: descent direction;
     gradient descent; Newton's method for minimisation; conjugate gradient; exact vs inexact
     line search; backtracking; Armijo condition; curvature condition; Wolfe conditions;
     line search vs trust region.
- **Tags**: `numerical-methods`, `time-integration`, `implicit-euler`, `optimization`,
  `constrained-optimization`, `augmented-lagrangian`, `line-search`, `gradient-descent`.
- **Links**: *Time integration* → *Root finding* (Newton); *Constrained optimisation* →
  *Descent methods and line search*.

### Batch 6. Computational geometry

- **New categories** at the root: *Computer graphics and simulation*; under it *Geometry*, and
  under that *Computational geometry*.
- **Source sections**: L2.1–2.4.
- **Decks**:
  1. **Linear algebra conventions for 3D**: homogeneous coordinates; affine transforms as 4×4
     matrices; points vs vectors (w = 1 / w = 0); column-major vs row-major storage;
     column vs row vectors; transform order; transforming normals (inverse transpose);
     handedness; Y-up vs Z-up conventions.
  2. **Rotations and quaternions**: Euler angles and gimbal lock; axis-angle; Rodrigues'
     formula; unit quaternions; rotating a vector with a quaternion; composing; double cover
     (q and −q); conversion to matrices; lerp + normalise vs slerp.
  3. **Barycentric coordinates**: definition on a triangle; computing them from areas or
     dot products; inside test; interpolating attributes; on a segment; projecting a point onto
     a triangle's plane; degenerate triangles; uses (skinning transfer, contact weights).
  4. **Geometric primitive tests**: closest point on a triangle (Voronoi regions); closest
     points between two segments; ray–triangle intersection (Möller–Trumbore); scalar triple
     product and orientation tests; signed point–plane distance; AABB overlap; degenerate cases
     and epsilons.
- **Tags**: `computer-graphics`, `computational-geometry`, `linear-algebra`, `quaternions`,
  `rotations`, `barycentric-coordinates`, `intersection-tests`.
- **Links**: *Geometric primitive tests* → *Floating point arithmetic*.

### Batch 7. Geometry processing

- **New category**: *Computer graphics and simulation > Geometry > Geometry processing*.
- **Source sections**: L3.
- **Decks**:
  1. **Triangle mesh data structures**: face–vertex lists; half-edge structure (twin, next,
     vertex, face); adjacency relations (VF, VV, EF, FF); the 1-ring; CSR adjacency arrays for
     GPUs; Euler characteristic V − E + F; indexed vs welded vertices; mesh libraries (VCG,
     OpenMesh, CGAL).
  2. **Mesh topology**: boundary edges and loops; manifold vs non-manifold edges and vertices;
     orientation and consistent winding; connected components; UV islands and seams; welding
     duplicate vertices; removing unreferenced vertices; dihedral pairs for bending.
  3. **Geodesic distances on meshes**: geodesic vs Euclidean distance; graph distance with
     Dijkstra; its error (metrication); fast marching; the heat method; exact methods (MMP);
     uses (attachments, parametrisation, remeshing).
- **Tags**: `computer-graphics`, `geometry-processing`, `triangle-meshes`, `half-edge`,
  `mesh-topology`, `geodesics`.
- **Links**: *Triangle mesh data structures* → *CUDA memory hierarchy and data layout* (flat
  arrays on GPUs); *Mesh topology* → *Barycentric coordinates*.

### Batch 8. Collision detection: broad phase

- **New categories**: *Computer graphics and simulation > Collision detection*, and under it
  *Broad phase*.
- **Source sections**: L6.1–6.3.
- **Decks**:
  1. **Bounding volume hierarchies**: broad vs narrow phase; bounding volumes (AABB, sphere,
     OBB, k-DOP); BVH structure; top-down construction and the surface area heuristic;
     refit vs rebuild for deforming meshes; inflating boxes (thickness, motion for CCD);
     tree quality.
  2. **Parallel BVH construction**: Morton codes and the Z-order curve; bit interleaving;
     sorting by Morton code; duplicate codes and 64-bit extension; Karras' parallel internal node
     construction; longest common prefix with count-leading-zeros; bottom-up box computation with
     atomic flags.
  3. **BVH traversal and spatial hashing**: stack-based traversal; stackless traversal with
     escape indices; BVH–BVH and self traversal; nearest-point queries with pruning; uniform
     grids; spatial hashing with large primes; sort-based cell lists (cell start/end); cell size
     choice; grid vs BVH.
- **Tags**: `collision-detection`, `broad-phase`, `bvh`, `morton-codes`, `spatial-hashing`,
  `computer-graphics`.
- **Links**: *Parallel BVH construction* → *Parallel primitives* (sort, scan) and → *Atomics,
  synchronisation and errors* (atomic flags).

### Batch 9. Collision detection: narrow phase and SDFs

- **New category**: *Collision detection > Narrow phase*.
- **Source sections**: L6.4–6.7.
- **Decks**:
  1. *Narrow phase >* **Discrete collision detection**: vertex–face and edge–edge pairs; why
     these two cover triangle contacts; proximity vs intersection; thickness; signed distance and
     normal; which side a vertex comes from; culling pairs that share vertices; representative
     triangles; orphan sets.
  2. *Narrow phase >* **Continuous collision detection**: tunnelling; linear motion over a time
     step; the coplanarity condition as a cubic in t; time of impact; checking the contact at the
     root; false negatives in floating point; robust alternatives (exact arithmetic,
     inclusion-based, conservative advancement); ray-cast CCD for vertices.
  3. *Collision detection >* **Signed distance functions**: definition and sign convention;
     gradient as normal; sphere, plane and box SDFs; rounding corners; transforming into local
     space; scaling issues; combining SDFs (min, smooth min); grid-sampled SDFs.
- **Tags**: `collision-detection`, `narrow-phase`, `continuous-collision-detection`,
  `signed-distance-functions`, `computer-graphics`.
- **Links**: *Continuous collision detection* → *Root finding* and → *Floating point
  arithmetic*; *Discrete collision detection* → *Geometric primitive tests*.

### Batch 10. Position-based dynamics

- **New categories**: *Computer graphics and simulation > Physics-based animation*, and under it
  *Position-based dynamics*.
- **Source sections**: L4.1–4.2, L5.1–5.3, L5.7, the docs' "Mass–Spring System" page.
- **Decks**:
  1. **Position-based dynamics**: the PBD loop (predict, project, update velocity); constraint
     functions and gradients; the projection step with inverse masses; pinned vertices
     (inverse mass 0); stiffness depending on iteration count; damping; velocity clamping;
     why PBD is popular in games.
  2. **Extended position-based dynamics**: compliance as inverse stiffness; α̃ = α/Δt²; the
     Lagrange multiplier per constraint and its update; resetting λ each step; XPBD as an
     approximation of implicit Euler; small steps (many substeps, one iteration);
     zero compliance for cloth stretch.
  3. **Cloth constraints in PBD**: distance (stretch) constraint and its gradient; dihedral
     bending constraint; long range attachments (tethers) and why they help; geodesic vs
     Euclidean rest lengths; binding a vertex to a moving surface; inequality vs equality
     constraints; Gauss-Seidel vs Jacobi projection with averaging.
- **Tags**: `physics-simulation`, `position-based-dynamics`, `xpbd`, `cloth-simulation`,
  `constraints`.
- **Links**: *Extended position-based dynamics* → *Time integration*; *Cloth constraints in
  PBD* → *Iterative solvers* and → *Geodesic distances on meshes*.

### Batch 11. Cloth mechanics

- **New category**: *Physics-based animation > Cloth mechanics*.
- **Source sections**: L4.3–4.4.
- **Decks**:
  1. **Finite elements for cloth membranes**: triangles as elements; rest shape matrix in a 2D
     frame; deformation gradient F (3×2); Green–Lagrange strain; St Venant–Kirchhoff material;
     stress and energy density; first Piola–Kirchhoff stress; forces as energy gradients;
     energy-based constraints in PBD.
  2. **Bending models for cloth**: why bending is much weaker than stretching; dihedral angle
     energy; discrete mean curvature; the cotangent formula; the isometric (quadratic) bending
     model and its constant Hessian; rest curvature; bending stiffness and fold size.
  3. **Fabric material parameters**: warp, weft and bias; anisotropy; orthotropic elasticity
     tensor; Young's moduli and shear modulus; Poisson ratios and their symmetry relation;
     friction (Coulomb, static vs kinetic); cloth thickness for collisions; measuring fabrics
     (Kawabata evaluation system, Cusick drape test).
- **Tags**: `physics-simulation`, `cloth-simulation`, `finite-element-method`,
  `continuum-mechanics`, `bending`, `anisotropy`, `fabrics`.
- **Links**: *Fabric material parameters* → *Fabrics, fibers and grain* (id 12); *Finite
  elements for cloth membranes* → *Cloth constraints in PBD*.

### Batch 12. Cloth collision handling and landmark papers

- **New category**: *Physics-based animation > Cloth collision handling*.
- **Source sections**: L7.4, L8, research literacy table.
- **Decks**:
  1. *Cloth collision handling >* **Contact constraints and particle collisions**: contact as
     an inequality constraint; vertex–face and edge–edge contact constraints with barycentric
     weights; collision passes; particle self-collision with spheres; ignoring pairs close at
     rest; friction on contacts; SDF collision response; limits (tunnelling, holes).
  2. *Cloth collision handling >* **Repulsion and impact zones**: layered collision handling
     (cheap response first, exact last); proximity repulsion impulses; impact zones; merging
     zones; rigid impact zones vs optimisation; zone solve as constrained optimisation;
     independent impacts; GPU zone solving.
  3. *Cloth collision handling >* **Untangling cloth**: why simulations assume an
     intersection-free start; edge–face intersections; intersection contours; intersection
     contour minimisation; global intersection analysis; open vs closed contours.
  4. *Cloth collision handling >* **Predictive contacts**: speculative/predictive contacts in
     game engines; contact distance from velocities; robustness at large time steps; cost;
     ghost contacts.
  5. *Physics-based animation >* **Landmark papers in cloth simulation**: Baraff–Witkin 1998;
     Provot 1995/1997; Bridson et al. 2002; PBD (Müller et al. 2007); XPBD (2016); Small steps
     (2019); long range attachments (2012); ARCSim (2012); Untangling cloth (2003);
     I-Cloth (2018).
- **Tags**: `physics-simulation`, `cloth-simulation`, `collision-response`, `impact-zones`,
  `untangling`, `research-papers`.
- **Links**: *Repulsion and impact zones* → *Constrained optimisation* and → *Continuous
  collision detection*; *Contact constraints and particle collisions* → *Signed distance
  functions* and → *BVH traversal and spatial hashing*; *Untangling cloth* → *Mesh topology*.

### Batch 13. Character animation

- **New category**: *Computer graphics and simulation > Character animation*.
- **Source sections**: L9.
- **Decks**:
  1. **Skeletal animation and skinning**: joints and the kinematic tree; local vs global
     transforms; bind pose and inverse bind matrices; linear blend skinning formula; weights per
     vertex; the candy-wrapper artefact; dual quaternion skinning; GPU skinning.
  2. **Keyframe animation in glTF**: nodes and the scene hierarchy; skins and joints;
     accessors, buffer views and buffers; animation channels and samplers; target paths
     (translation, rotation, scale, weights); interpolation modes (STEP, LINEAR, CUBICSPLINE);
     slerp for rotations.
  3. **The SMPL body model family**: template mesh; shape blend shapes (β) from PCA; pose blend
     shapes; joint regressor; LBS on top; SMPL vs SMPL-H vs SMPL-X; MANO hands and hand PCA;
     neutral and gendered models; licensing of the models.
  4. **Motion capture data**: marker-based capture; AMASS (what it unifies, NPZ contents); root
     translation and pose parameters; frame rates and resampling; up-axis conversion;
     retargeting; foot sliding and cleanup.
  5. **Dressing parametric bodies**: canonical space (T-pose, zero shape); garment template;
     nearest-point correspondence; transferring skinning weights and blend shapes by barycentric
     interpolation; interpolating from rest pose to the first frame; pre-simulation settling;
     binding constraints as a safety net; learned garment models.
- **Tags**: `character-animation`, `skinning`, `gltf`, `smpl`, `motion-capture`,
  `digital-humans`, `computer-graphics`.
- **Links**: *Skeletal animation and skinning* → *Rotations and quaternions*; *Dressing
  parametric bodies* → *Barycentric coordinates* and → *Cloth constraints in PBD* (binding).

### Batch 14. Rendering

- **New categories**: *Computer graphics and simulation > Graphics software*, and under it
  *Rendering*.
- **Source sections**: L1.7, L10.2, L13 (headless).
- **Decks**:
  1. **OpenGL fundamentals**: contexts and the core profile; GLFW and function loaders (GLAD);
     vertex buffers, vertex arrays and element buffers; vertex, geometry and fragment shaders;
     uniforms; the depth buffer; MSAA; vsync; wireframe mode; double buffering.
  2. **Shadow mapping**: two passes; rendering depth from the light; light-space matrix;
     orthographic vs perspective light projection; depth comparison; shadow acne and bias;
     front-face culling during the depth pass; peter-panning; PCF filtering.
  3. **Sharing GPU buffers and headless rendering**: CUDA–OpenGL interop (register, map, get
     pointer, unmap); avoiding CPU round trips; why OpenGL needs a context; hidden windows;
     X servers on headless machines; Xvfb and VirtualGL; EGL for windowless contexts.
- **Tags**: `computer-graphics`, `opengl`, `rendering`, `shaders`, `shadow-mapping`,
  `cuda-opengl-interop`, `headless`.
- **Links**: *Sharing GPU buffers and headless rendering* → *CUDA memory hierarchy and data
  layout* and → *Docker for GPU workloads*.

### Batch 15. Engines, tools, formats and data generation

- **Source sections**: L10.1, L10.3–10.4, L11, L13.
- **Decks** (all under *Graphics software*):
  1. **Game engine architecture**: entity/actor and component model; component life cycle
     (start, update, fixed update, destroy); the game loop; fixed timestep with an accumulator;
     interpolating rendered states; events and callbacks; engine-wide services; scene queries.
  2. **Developer tools for simulation**: immediate-mode GUI (Dear ImGui) vs retained mode;
     timing panels; debug draw (lines, points, boxes, arrows); mouse picking with a ray from the
     camera; grabbing a vertex by pinning it; structured logging with levels (spdlog);
     command-line options and config files.
  3. **3D data formats**: OBJ (positions, UVs, normals as separate index streams, why seams
     duplicate vertices); glTF/GLB; Alembic (archive, objects, schemas, samples, time sampling,
     Ogawa); NPY/NPZ; FBX and USD as context; mesh caches vs rigs.
  4. **Synthetic data generation at scale**: why simulate datasets; varying shapes, motions,
     garments and materials; batch jobs and exit codes; watchdogs; headless runs; throughput vs
     quality settings; reproducibility (seeds, pinned versions, saved configs); quality checks
     on outputs.
- **Tags**: `game-engines`, `developer-tools`, `file-formats`, `alembic`, `gltf`,
  `synthetic-data`, `computer-graphics`.
- **Links**: *Synthetic data generation at scale* → *Sharing GPU buffers and headless rendering*
  and → *Testing numerical software*; *3D data formats* → *Keyframe animation in glTF*;
  *Developer tools for simulation* → *Debugging and profiling simulations*.

### Batch 16. Digital garment making

- **New category**: *Textile crafts > Digital garment making* (Textile crafts goes from 4 to 5
  children).
- **Source sections**: L12, the docs' "Preparing your own asset" page.
- **Decks**:
  1. **Virtual garment design**: 2D sewing patterns and 3D draping; avatars/mannequins and their
     pose; arranging pieces around the body; sewing lines; simulation-based draping; fabric
     presets; export settings (scale, axis, welding, thin vs thick); tools (Marvelous Designer,
     CLO 3D, Browzwear).
  2. **UV layout for garments**: UV islands as pattern pieces; overlapping islands; texel
     density and uniform scale; packing into [0, 1]; seams; orientation along the grain; UV
     tools (RizomUV, Blender).
  3. **Preparing garments for simulation**: canonical pose templates; one template per body
     model; naming conventions; marking anchor vertices; attachment and binding regions (UV
     island, neighbourhood, boundary, seams); stiffness and distance per region; mesh hygiene
     (normals, welded seams, manifoldness).
- **Tags**: `textile-crafts`, `digital-garments`, `patternmaking`, `uv-mapping`,
  `garment-simulation`.
- **Links**: *Virtual garment design* → *Overview of other textile crafts* (id 22, patternmaking)
  and → *Fabric material parameters*; *Preparing garments for simulation* → *Dressing
  parametric bodies* and → *Mesh topology*.

# UV layout card images: progress

Tracks the SVG images planned for the UV mapping and UV layout cards. Images are made one card
at a time, following `svg_images.md` (generator in `svg-tools/`, build, preview at phone width,
`fc_check`). Update the status column when an image is done (`svg/<id>.svg` exists).

Decks:

- **UV mapping** (id 206): Flashcards > Computer graphics and simulation > Geometry > Geometry
  processing > UV mapping
- **UV layout for garments** (id 103): Flashcards > Textile crafts > Digital garment making >
  UV layout for garments
- **Mesh topology** (id 60): Flashcards > Computer graphics and simulation > Geometry > Geometry
  processing > Mesh topology

## Planned images, in order

| # | Card | Deck | Question | Image idea | Status |
|---|---|---|---|---|---|
| 1 | 1459 | 206 | What is the UV layout (UV map) of a mesh? | A simple mesh (cube or small garment) next to its islands in the unit square, matching faces in matching colours | done: cube and its 3 islands (`svg/1459.svg`) |
| 2 | 1460 | 206 | What does UV unwrapping a mesh do? | A tube cut along a seam and unrolled flat (possibly animated: cut, open, flatten) | done: 3 still steps, seam → island edges (`svg/1460.svg`) |
| 3 | 741 | 103 | Why can a garment's UV layout be taken from its sewing pattern with almost no distortion? | A flat pattern piece next to the same piece draped | done: A-line skirt, two pieces in UV vs draped (`svg/741.svg`) |
| 4 | 1463 | 103 | How does a sewn dart appear in a garment's UV layout? | An island with an open wedge next to the piece with the dart sewn into a cone; a stripe meeting itself at an angle on the dart line | done: open wedge vs sewn dart with chevron stripes (`svg/1463.svg`) |
| 5 | 1467 | 103 | How are a garment's UV islands placed so that horizontal stripes match across a side seam? | Front and back islands with stripes: offset in $v$ (no match) vs aligned (match) | done: ½ repeat (jump) vs 1 repeat (match), with sewn views (`svg/1467.svg`) |
| 6 | 748 | 206 | How is a checkerboard texture used to check a mesh's UV layout? | Even squares on a good island, stretched squares on a distorted one, larger squares on an island of different texel density | done: three checker patches, good / distortion / low density (`svg/748.svg`) |
| 7 | 742 | 206 | Why are overlapping islands a problem in a mesh's UV layout? | Two overlapping islands with a logo in the shared area, appearing on both parts of the model | done: front + sleeve islands, logo twice on the model (`svg/742.svg`) |
| 8 | 749 | 206 | What is a flipped UV island, and how is it detected? | A triangle's winding $a \to b \to c$ in 3D vs its reversed winding in UV, with a mirrored "R" | done: correct vs flipped, UV winding and signed area, R vs mirrored R on the model (`svg/749.svg`) |
| 9 | 746 | 103 | Why should packing keep a garment's UV islands aligned with the fabric grain? | Islands packed with vertical grain lines vs freely rotated, stripes at random angles | done: aligned vs rotated packing, pieces on the garment (`svg/746.svg`) |
| 10 | 1458 | 206 | What are the UV coordinates of a textured triangle mesh? | A 3D triangle whose corners map to three points of the texture square, the texture patch appearing on it | done: mesh triangle, texture with UV points, mapped patch (`svg/1458.svg`) |

## Weaker candidates, judged after the planned images

| Card | Deck | Question | Verdict | Status |
|---|---|---|---|---|
| 1462 | 103 | How does a pattern piece marked "cut on fold" appear in a garment's UV layout? | image: the half pattern on folded fabric, then the unfolded symmetric island with no seam along the fold line | done: half pattern on the fold, whole striped island (`svg/1462.svg`) |
| 744 | 206 | Why are a mesh's UV coordinates normalised into $[0, 1]$? | no image: the text states the rule; stretched squares are shown by 748 | marked |
| 1464 | 103 | Tiling a 10 cm swatch at true size | no image: arithmetic stated in the text | marked |
| 428 | 60 | What is a UV island? | no image: covered by 1459, 741 and 427 | marked |

## Already illustrated

- 427 (Mesh topology): UV seam edge, `svg/427.svg`
- 745 (UV mapping): margin between packed islands, `svg/745.svg`

## No image needed

All marked "no image" in the database:

- 743 (texel density): the checker image of 748 covers it.
- 750 (Blender operations), 1465 (two UV sets), 1466 (placement prints): workflow or software
  facts that the text states fully.
- 1461 (seam allowance), 747 (seam placement): the text is clear on its own; the images of 427
  and 741 show where islands and seams lie.

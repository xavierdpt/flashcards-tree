# Python generators (svg_images.md): node svg-tools/build.mjs --docker <id>
# Built from svg-tools/ as the context; the dependencies live in /opt/venv, outside the
# repository that build.mjs mounts on /work (read-only).
FROM python:3.12-slim-bookworm
RUN python -m venv /opt/venv
ENV PATH=/opt/venv/bin:$PATH MPLBACKEND=svg
COPY python/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

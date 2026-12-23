# The demo environment, built and run by demo_tools/claude-demo. Claude Code itself is not in the
# image: the host's binary is mounted.
FROM docker:29-cli AS docker
FROM debian:trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      bash ca-certificates curl file git jq less procps python3 ripgrep xauth xclip \
 && rm -rf /var/lib/apt/lists/*
COPY --from=docker /usr/local/bin/docker /usr/libexec/docker-real
COPY --from=docker /usr/local/libexec/docker/cli-plugins/docker-buildx /usr/local/libexec/docker/cli-plugins/
COPY docker-wrapper /usr/local/bin/docker
# the same ids as on the host, so that the files written in the project belong to the host's user
ARG UID GID
RUN chmod 755 /usr/local/bin/docker \
 && { getent group "$GID" >/dev/null || groupadd -g "$GID" user; } \
 && useradd -M -K UID_MAX=4294967290 -u "$UID" -g "$GID" -d /home/user -s /bin/bash user
WORKDIR /home/user/project

# Claude Code CLI for the second subscription account. Credentials live in a named Docker volume
# (mounted at /home/node/.claude), so this never touches the host's `claude` login or dev chats.
FROM node:22-slim
RUN npm install -g @anthropic-ai/claude-code && npm cache clean --force
USER node
WORKDIR /work
ENV DISABLE_AUTOUPDATER=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1
ENTRYPOINT ["claude"]

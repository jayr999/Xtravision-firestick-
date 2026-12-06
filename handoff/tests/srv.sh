#!/bin/bash
curl -s -o /dev/null -m 1 http://localhost:8765/index.html || (cd /tmp/claude-0/-home-claude/4fe2af88-41a6-5eae-88c9-2ceb8a2f0b3a/scratchpad/proj && setsid nohup python3 -m http.server 8765 >/dev/null 2>&1 &)
sleep 1

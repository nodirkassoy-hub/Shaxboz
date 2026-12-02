#!/bin/bash
set -e
F=$1
cd /home/user/Shaxboz
./node_modules/.bin/esbuild "qa-lab/$F" --bundle --platform=node --format=cjs --outfile=qa-lab/out.js \
  --external:jsdom --external:react --external:react-dom --external:react-dom/client \
  --external:zustand --external:recharts --external:lucide-react --external:clsx \
  --loader:.tsx=tsx --loader:.ts=ts --jsx=automatic \
  --alias:@=/home/user/Shaxboz/src \
  --alias:next/link=/home/user/Shaxboz/qa-lab/shim-link.tsx \
  --alias:next/navigation=/home/user/Shaxboz/qa-lab/shim-nav.ts \
  --define:process.env.NODE_ENV='"development"' --log-level=error
NODE_PATH=/home/user/Shaxboz/node_modules:/home/user/Shaxboz/qa-lab/node_modules node qa-lab/out.js "${@:2}"

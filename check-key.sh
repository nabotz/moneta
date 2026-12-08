#!/usr/bin/env bash
# Verifies the Coingecko key in .env without printing it.
set -a; . "$(dirname "$0")/.env"; set +a
if [ -z "$COINGECKO_API_KEY" ]; then echo "COINGECKO_API_KEY is empty in .env"; exit 1; fi
curl -s -H "x-cg-pro-api-key: $COINGECKO_API_KEY" "https://pro-api.coingecko.com/api/v3/key"; echo

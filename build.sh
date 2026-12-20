#!/bin/sh
cd "$(dirname "$0")" && mkdir -p bin && swiftc -O src/moire.swift -o bin/moire && swiftc -O src/slide.swift -o bin/slide

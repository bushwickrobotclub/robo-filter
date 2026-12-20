#!/bin/sh
# cmp.sh <ig.jpg> <mine.png> <out.png> [crop=WxH:X:Y]  side-by-side crop, plain + shadow-boosted
C=${4:-crop=600:450:100:850}
ffmpeg -v error -y -i "$1" -i "$2" -filter_complex "[0]$C,split[a1][a2];[1]$C,split[b1][b2];[a2]curves=all='0/0 0.2/1 1/1'[a3];[b2]curves=all='0/0 0.2/1 1/1'[b3];[a1][b1][a3][b3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0" "$3"

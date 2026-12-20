#!/bin/sh
# sheet.sh <ig.jpg> <clean> <mine.png> <out.png> [cropX cropY]  : full frames on top, 1:1 crops (+shadow boost) below. Columns: Instagram | clean input | mine
X=${5:-100}; Y=${6:-1000}
ffmpeg -v error -y -i "$1" -i "$2" -i "$3" -filter_complex \
"[0]split=2[i0][i1];[1]split=2[j0][j1];[2]split=2[k0][k1];
 [i0]scale=500:667[a0];[j0]scale=500:667[b0];[k0]scale=500:667[c0];
 [i1]crop=500:330:$X:$Y,split[a2][a2b];[j1]crop=500:330:$X:$Y,split[b2][b2b];[k1]crop=500:330:$X:$Y,split[c2][c2b];
 [a2b]curves=all='0/0 0.2/1 1/1'[a3];[b2b]curves=all='0/0 0.2/1 1/1'[b3];[c2b]curves=all='0/0 0.2/1 1/1'[c3];
 [a0][b0][c0][a2][b2][c2][a3][b3][c3]xstack=inputs=9:layout=0_0|500_0|1000_0|0_667|500_667|1000_667|0_997|500_997|1000_997:fill=black" "$4"

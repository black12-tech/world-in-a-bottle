set -e
W=416 H=520 Q=1 node tests/look.js "$@"
montage $(printf "/tmp/test%s.jpg " "$@") -tile 5x -geometry 240x300+1+1 -background black /tmp/contacts.jpg

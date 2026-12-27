#!/bin/bash
# dist と tools を、GitHub の florigen の手元の写しにまとめて記録する（送るのは別）： bash mkrepo.sh "変更の説明"
set -e
W=/home/claude/work/web; R=/home/claude/florigen; [ -d $R/.git ] || { echo "先に clone する"; exit 1; }; cd $R
find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r $W/dist/. .
mkdir -p tools/gas tools/admin tools/test
cp $W/{build.py,fonts.py,icon.py,sw.tpl.js,web.js,school.js,config.js,mkrepo.sh} tools/; sed "s#__SITE__#$(python3 -c "import json;print(json.load(open('$W/site.json'))['site'])")#" $W/gas/Code.gs > tools/gas/Code.gs; cp $W/admin/* tools/admin/; cp $W/test/gas.mjs tools/test/; cp $W/tools.md tools/README.md
[ -f $W/site.json ] && cp $W/site.json tools/ || echo '{"send":""}' > tools/site.json
git add -A; git commit -q -m "$1"; git log --oneline | head -3; git count-objects -vH | grep size-pack; du -sh --exclude=.git . ; ls

echo "installing python dependencies"
pip install keyboard aiohttp
cd front
echo "installing npm dependencies"
npm install
echo "building front"
npm run build
echo "copying resource"
cp dist/* -r ../backend/static/

read -n 1 -p "start server now?(y/n)" ans
if [ "$ans" == "y" ] 
then 
    cd ../backend
    python main.py
fi
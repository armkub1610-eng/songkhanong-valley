# ทรงคนอง Valley • สมุดผลผลิต

เปิด index.html พร้อม gallery.js ในเบราว์เซอร์ WebGL2 หรือรัน python3 -m http.server 8000 --bind 127.0.0.1 แล้วเข้า http://127.0.0.1:8000
ลากหมุนทีละชิ้น หรือกด Tab แล้วใช้ลูกศรซ้ายขวา

## Three.js r180
```js
import {crop, names} from './crops.mjs'
const fruit = crop('pineapple')
scene.add(fruit)
console.log(Object.keys(names))
```
ใช้แสง HemisphereLight และ DirectionalLight โมเดลแต่ละชิ้นเป็น Group ที่มี Mesh เดียว ใช้ clone() เมื่อวางซ้ำและ dispose geometry/material เมื่อเลิกใช้ทุกสำเนา
หลังแก้ไขใช้ npm ci ตามด้วย npm test และ npm run build

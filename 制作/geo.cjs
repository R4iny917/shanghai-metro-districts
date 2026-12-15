const d3=require('./d3.js'),fs=require('fs')
const projection=d3.geoMercator().center([121.47,31.23]).scale(6378.137*Math.cos(31.23*Math.PI/180)).translate([0,0])
function convert(v){
 if(Array.isArray(v)&&v.length===2&&v[0]>119&&v[0]<124&&v[1]>29&&v[1]<34)return projection(v).map(z=>+z.toFixed(4))
 if(v&&typeof v==='object') for(let k in v)v[k]=convert(v[k])
 return v
}
const d=convert(JSON.parse(fs.readFileSync('unprojected.json')))
fs.writeFileSync('atlas.json',JSON.stringify(d))

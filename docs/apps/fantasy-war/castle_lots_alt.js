// 町の区画を格子2mにそろえる別案(12-12 作成、ユーザー指示 12-13「両方を残す」で併記)。
// 本流は castle_gen.js の lotGrid(通りごとの格子)。こちらは世界の座標そのものを2mの倍数に丸める案で、
// いまは使っていない。区画の幅・奥行き・間隔を2mの倍数に丸め、置く位置も2mの倍数に丸める。
export function lotSnapWorld(o){return{...o,lw:Math.round(o.lw/2)*2,ld:Math.round(o.ld/2)*2,gap:Math.round(o.gap/2)*2}}
export function lotPosWorld(x,z){return[Math.round(x/2)*2,Math.round(z/2)*2]}

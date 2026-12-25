import { departures, district } from './frontier'
export const routes = [
  {
    name: '湖岸来信',
    ids: ['gulls', 'mill', 'arch', 'light'],
    paint: '湖心蓝',
    colors: [0x176e96, 0x1caacf],
  },
  { name: '追风者', ids: ['deer', 'balloon', 'eagle', 'ray'], paint: '蜜糖金', colors: [0xc36a12, 0xffb82c] },
  {
    name: '四境巡航',
    ids: ['sloop', 'summit', 'pagoda', 'zeppelin'],
    paint: '暮光紫',
    colors: [0x523778, 0x996ad8],
  },
  {
    name: '四境远航',
    ids: ['tramway', 'dolphins', 'canyon', 'fireflies'],
    paint: '极光青',
    colors: [0x156b73, 0x38cbb8],
  },
  {
    name: '云上奇谭',
    ids: ['skymill', 'skyring', 'skywhale', 'skyjelly'],
    paint: '云端鎏金',
    colors: [0xc9b48a, 0xfff3d4],
  },
  {
    name: '四境秘境',
    ids: ['seaarch', 'redarch', 'auroralake', 'spirittree'],
    paint: '星夜流光',
    colors: [0x1f3a68, 0x569cf0],
  },
]
export function remaining(route: (typeof routes)[number], photos: ReadonlyMap<string, unknown>) {
  return route.ids.filter((id) => !photos.has(id))
}
export function region(x: number, z: number) {
  const outer = district(x, z)
  if (outer) return departures[outer].name
  if (Math.abs(z) > 465 && Math.abs(z) > Math.abs(x)) return z > 0 ? '珊瑚湾' : '松月湖'
  if (Math.abs(x) > 440) return x > 0 ? '星落岭' : '西风高地'
  return '晨曦山谷'
}

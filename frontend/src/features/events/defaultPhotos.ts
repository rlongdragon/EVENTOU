import coastPhoto from '../../assets/photos/coast.jpg';
import badouziChaojingPhoto from '../../assets/photos/defaults/badouzi-chaojing.jpg';
import badouziCoastPhoto from '../../assets/photos/defaults/badouzi-coast.jpg';
import badouziPortPhoto from '../../assets/photos/defaults/badouzi-port.jpg';
import badouziPhoto from '../../assets/photos/defaults/badouzi.jpg';
import bishaPortPhoto from '../../assets/photos/defaults/bisha-port-2021.jpg';
import chaojing2021Photo from '../../assets/photos/defaults/chaojing-2021.jpg';
import chaojing3Photo from '../../assets/photos/defaults/chaojing-3.jpg';
import chaojingEcologyPhoto from '../../assets/photos/defaults/chaojing-ecology.jpg';
import chaojingPhoto from '../../assets/photos/defaults/chaojing.jpg';
import chaojingRocksPhoto from '../../assets/photos/defaults/chaojing2.jpg';
import hepingCliffsPhoto from '../../assets/photos/defaults/heping-cliffs.jpg';
import hepingIslandPhoto from '../../assets/photos/defaults/heping-island.jpg';
import isletTrailPhoto from '../../assets/photos/defaults/islet-trail.jpg';
import keelungCityPhoto from '../../assets/photos/defaults/keelung-city-2022.jpg';
import keelungHarborPanoramioPhoto from '../../assets/photos/defaults/keelung-harbor-panoramio.jpg';
import keelungHarborPhoto from '../../assets/photos/defaults/keelung-harbor.jpg';
import keelungIsletPhoto from '../../assets/photos/defaults/keelung-islet.jpg';
import keelungIsletsPhoto from '../../assets/photos/defaults/keelung-islets-2025.jpg';
import keelungPort2011Photo from '../../assets/photos/defaults/keelung-port-2011.jpg';
import keelungPort2022Photo from '../../assets/photos/defaults/keelung-port-2022.jpg';
import keelungTowerPhoto from '../../assets/photos/defaults/keelung-tower.jpg';
import lighthousePhoto from '../../assets/photos/defaults/lighthouse.jpg';
import loversLakePhoto from '../../assets/photos/defaults/lovers-lake.jpg';
import ntouPhoto from '../../assets/photos/defaults/ntou.jpg';
import nuandongStreamPhoto from '../../assets/photos/defaults/nuandong-stream.jpg';
import nuandongTrailPhoto from '../../assets/photos/defaults/nuandong-trail.jpg';
import portPhoto from '../../assets/photos/defaults/port.jpg';
import shiqiulingViewPhoto from '../../assets/photos/defaults/shiqiuling-view.jpg';
import waimushanPhoto from '../../assets/photos/defaults/waimushan.jpg';
import waimushanPortPhoto from '../../assets/photos/defaults/waimushan-port-2021.jpg';
import wangyou1Photo from '../../assets/photos/defaults/wangyou-1.jpg';
import wangyou2Photo from '../../assets/photos/defaults/wangyou-2.jpg';
import wangyou2022APhoto from '../../assets/photos/defaults/wangyou-2022-a.jpg';
import wangyou2022BPhoto from '../../assets/photos/defaults/wangyou-2022-b.jpg';
import wangyouPhoto from '../../assets/photos/defaults/wangyou.jpg';
import harborPhoto from '../../assets/photos/harbor.jpg';
import ridgePhoto from '../../assets/photos/ridge.jpg';
import type { DefaultPhoto } from './eventImage';

/** 活動沒有自己的圖時使用的預設圖池（照片來源與授權見 PHOTO_CREDITS） */
export const DEFAULT_PHOTOS: DefaultPhoto[] = [
  { src: ntouPhoto, place: '海洋大學 · NTOU' },
  { src: coastPhoto, place: '和平島 · Keelung' },
  { src: badouziPhoto, place: '八斗子 · Badouzi' },
  { src: ridgePhoto, place: '合歡山 · Hehuanshan' },
  { src: chaojingPhoto, place: '潮境公園 · Chaojing' },
  { src: lighthousePhoto, place: '基隆燈塔 · Keelung' },
  { src: harborPhoto, place: '基隆嶼 · Keelung Islet' },
  { src: wangyouPhoto, place: '望幽谷 · Wangyou' },
  { src: portPhoto, place: '基隆港 · Port of Keelung' },
  { src: waimushanPhoto, place: '外木山 · Waimushan' },
  { src: chaojingRocksPhoto, place: '潮境公園 · Chaojing' },
  { src: badouziChaojingPhoto, place: '八斗子潮境公園 · Badouzi Chaojing' },
  { src: badouziCoastPhoto, place: '八斗子海岸 · Badouzi Coast' },
  { src: badouziPortPhoto, place: '八斗子漁港 · Badouzi Harbor' },
  { src: bishaPortPhoto, place: '碧砂漁港 · Bisha Harbor' },
  { src: chaojing2021Photo, place: '潮境公園 · Chaojing' },
  { src: chaojing3Photo, place: '潮境公園 · Chaojing' },
  { src: chaojingEcologyPhoto, place: '潮境公園 · Chaojing' },
  { src: hepingCliffsPhoto, place: '和平島海蝕崖 · Heping Island' },
  { src: hepingIslandPhoto, place: '和平島公園 · Heping Island' },
  { src: isletTrailPhoto, place: '基隆嶼步道 · Keelung Islet' },
  { src: keelungCityPhoto, place: '基隆市景 · Keelung City' },
  { src: keelungHarborPanoramioPhoto, place: '基隆港 · Keelung Harbor' },
  { src: keelungHarborPhoto, place: '基隆港 · Keelung Harbor' },
  { src: keelungIsletPhoto, place: '基隆嶼 · Keelung Islet' },
  { src: keelungIsletsPhoto, place: '基隆嶼群島 · Keelung Islets' },
  { src: keelungPort2011Photo, place: '基隆港 · Keelung Harbor' },
  { src: keelungPort2022Photo, place: '基隆港 · Keelung Harbor' },
  { src: keelungTowerPhoto, place: '基隆塔 · Keelung Tower' },
  { src: loversLakePhoto, place: '情人湖 · Lovers Lake' },
  { src: nuandongStreamPhoto, place: '暖東峽谷 · Nuandong Canyon' },
  { src: nuandongTrailPhoto, place: '暖東峽谷 · Nuandong Canyon' },
  { src: shiqiulingViewPhoto, place: '獅球嶺 · Shiqiuling' },
  { src: waimushanPortPhoto, place: '外木山漁港 · Waimushan Harbor' },
  { src: wangyou1Photo, place: '望幽谷 · Wangyou Valley' },
  { src: wangyou2Photo, place: '望幽谷 · Wangyou Valley' },
  { src: wangyou2022APhoto, place: '望幽谷 · Wangyou Valley' },
  { src: wangyou2022BPhoto, place: '望幽谷 · Wangyou Valley' },
];

/** 首頁底部的照片署名：作者與授權 */
export const PHOTO_CREDITS = [
  {
    description: '基隆嶼、八斗子、潮境公園、基隆港、外木山、望幽谷、獅球嶺等照片',
    author: 'Taiwankengo',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Taiwankengo',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    description: '海大校園',
    author: 'Taiwankengo',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Taiwankengo',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  {
    description: '基隆嶼',
    author: 'LiCheng Shih',
    authorUrl: 'https://www.flickr.com/photos/papilioshih/50519040181/',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
  {
    description: '和平島公園',
    author: 'Supanut Arunoprayote',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Supanut_Arunoprayote',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    description: '和平島海蝕崖',
    author: '寺人孟子',
    authorUrl: 'https://commons.wikimedia.org/wiki/File:和平島公園海蝕崖.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    description: '暖東峽谷',
    author: 'Outlookxp',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Outlookxp',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    description: '和平島海岸、潮境公園、情人湖、八斗子及望幽谷 Panoramio 照片',
    author: 'lienyuan lee',
    authorUrl: 'https://web.archive.org/web/20161030232411/http://www.panoramio.com/user/6452510',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
  {
    description: '基隆市景',
    author: 'bryan...',
    authorUrl: 'https://www.flickr.com/photos/bryansjs/51936360048/',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
  },
  {
    description: '基隆港',
    author: 'Rutger van der Maar',
    authorUrl: 'https://www.flickr.com/photos/rutgervandermaar/32045167247/',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
  {
    description: '基隆港',
    author: 'jeff~',
    authorUrl: 'https://www.flickr.com/photos/jphotos/6156266241/',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
  {
    description: '基隆塔與主普壇',
    author: '基隆市政府',
    authorUrl: 'https://www.klcg.gov.tw/tw/klcg1/3168-278169.html',
    license: '政府網站開放資料授權（須註明來源）',
    licenseUrl: 'https://www.klcg.gov.tw/tw/klcg1/3168-278169.html',
  },
  {
    description: '合歡山雲海',
    author: 'Quintin Lin',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Quintin_Lin',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
  },
  {
    description: '清水模牆面',
    author: 'Gryffindor',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Gryffindor',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    description: '鼻頭角',
    author: 'Liu Dyson',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Liu_Dyson',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
];

const genreIcons={
climate:'<circle cx="16" cy="13" r="6"/><path d="M16 2v3M16 21v3M5 13H2m28 0h-4M8 5l2 3m12 10 3 3M25 5l-3 3"/><path d="M12 31h20a7 7 0 0 0 0-14 9 9 0 0 0-16 1 6 6 0 0 0-4 13Z" fill="#f3f7ef"/>',
land:'<path d="M5 8l11-4 10 4 10-4v28l-10 4-10-4-11 4Z M16 4v28m10-24v28"/>',
terrain:'<path d="M2 32 15 10l8 12 6-10 11 20Z M10 18l5-8 5 8-5-2Z"/>',
population:'<circle cx="20" cy="10" r="5"/><circle cx="7" cy="16" r="3.8"/><circle cx="33" cy="16" r="3.8"/><path d="M13 32v-9a7 7 0 0 1 14 0v9M2 32v-7a5 5 0 0 1 9-3m18 0a5 5 0 0 1 9 3v7"/>',
agriculture:'<path d="M20 37V4m0 13C10 17 6 12 7 5c9 0 13 5 13 12Zm0 8C30 25 34 20 33 13c-9 0-13 5-13 12ZM20 32C9 32 6 27 6 20c8 0 14 4 14 12Z"/>',
fishery:'<path d="M3 20C13 8 25 9 31 20c-6 11-18 12-28 0Zm28 0 8-9v18Z"/><circle cx="12" cy="18" r="1.5" fill="currentColor"/>',
forestry:'<path d="M17 3 6 17h5L2 29h14v8m2-8h13L22 17h5L17 3Zm17 10-5 11h4v8"/>',
industry:'<path d="M3 35V17l11 6V13l11 6V8l10 1 3 26ZM9 28h3m7 0h3m7 0h3"/>',
energy:'<path d="M23 2 9 22h11l-3 16 15-22H21Z"/>',
trade:'<path d="M2 26h36l-7 10H9ZM10 26V13h20v13M20 13V4m-7 15h5m4 0h5"/><path d="M3 39h34"/>',
transport:'<rect x="9" y="3" width="22" height="29" rx="5"/><path d="M9 20h22M13 32l-5 6m19-6 5 6M12 10h16m-15 16h3m8 0h3"/>',
environment:'<path d="M20 3 35 9v11c0 8-6 14-15 18C11 34 5 28 5 20V9Z"/><path d="m13 19 5 5 10-11"/>',
regions:'<path d="M20 37S8 24 8 15a12 12 0 0 1 24 0c0 9-12 22-12 22Z"/><circle cx="20" cy="15" r="4"/>',
statistics:'<path d="M5 4v32h32M11 29V18h5v11m5 0V11h5v18m5 0V5h5v24"/>'
};
const genres=[['climate','気候編','気候 気象 気温 降水量 雨温図']];
const levels={basic:'基礎',applied:'応用'};
const makeContent=allCities=>[
{id:'overview',title:'日本の6つの気候',level:'basic',desc:'代表6都市のコラム・雨温図・比較・クイズ',keys:'気候区分 雨温図 札幌 新潟 東京 松本 高松 那覇 北海道 日本海 太平洋 瀬戸内 中央高地 南西諸島 年間降水量 ランキング 都市比較 ヒートマップ 年較差 日較差 温帯 冷帯 亜寒帯 亜熱帯 季節風 モンスーン からっ風 海流 黒潮 親潮 クイズ 月別 受験 判別',art:'<path d="M48 5 57 12 48 19 47 27 42 30 39 41 26 49 18 48 13 55 7 51 14 42 24 40 33 31 37 24 41 14Z" fill="#9ebaa9"/><circle cx="48" cy="12" r="3" fill="#749abc"/><circle cx="41" cy="28" r="3" fill="#467e9f"/><circle cx="26" cy="43" r="3" fill="#d2a050"/><path d="M9 11v15h21" stroke="#78988e" fill="none"/><path d="M12 22h3V17h3v5h3V12h3v10h3" stroke="#4589ab" fill="none"/>'},
 {id:'appliedRain',title:'全国30都市の雨温図',level:'applied',desc:'全国30都市の発見コラム・比較・クイズ',keys:'雨温図 全国 30都市 比較 ヒートマップ ランキング '+allCities.map(c=>c.name+' '+c.pref+' '+c.station).join(' '),art:'<path d="M8 7v44h54" fill="none" stroke="#78988e"/><path d="M14 50V35m9 15V22m9 28V14m9 36V31m9 19V8m9 42V28" stroke="#408eae" stroke-width="6"/><path d="M14 35 23 29 32 19 41 12 50 17 59 30" stroke="#c3673b" stroke-width="2" fill="none"/>'},
];

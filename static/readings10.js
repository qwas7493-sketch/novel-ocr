'use strict';
// Small, deliberately conservative starter list. Not a complete Japanese dictionary.
const Reading10=(()=>{
 const starter=`明日 あした あす みょうにち
今日 きょう こんにち
昨日 きのう さくじつ
一日 いちにち ついたち
二日 ふつか
大人 おとな
子供 こども
子ども こども
先生 せんせい
生徒 せいと
学校 がっこう
教室 きょうしつ
職員室 しょくいんしつ
放課後 ほうかご
授業 じゅぎょう
仕事 しごと
時間 じかん
時計 とけい
場所 ばしょ
世界 せかい
希望 きぼう
個性 こせい
力 ちから りき りょく
敵 てき かたき
気配 けはい
声 こえ
音 おと
言葉 ことば
名前 なまえ
気持ち きもち
心 こころ
気分 きぶん
記憶 きおく
夢 ゆめ
友達 ともだち
友人 ゆうじん
家族 かぞく
父 ちち
母 はは
兄 あに
姉 あね
弟 おとうと
妹 いもうと
人 ひと じん にん
男 おとこ
女 おんな
男性 だんせい
女性 じょせい
自分 じぶん
相手 あいて
彼 かれ
彼女 かのじょ
私 わたし わたくし
僕 ぼく
俺 おれ
君 きみ くん
目 め
手 て
足 あし
頭 あたま
顔 かお
髪 かみ
鼻 はな
口 くち
耳 みみ
身体 からだ しんたい
体 からだ たい
背中 せなか
部屋 へや
窓 まど
扉 とびら
家 いえ うち
街 まち
道 みち
駅 えき
電車 でんしゃ
天気 てんき
雨 あめ
雪 ゆき
風 かぜ
空 そら
朝 あさ
昼 ひる
夜 よる
夕方 ゆうがた
今 いま
昔 むかし
未来 みらい
最後 さいご
最初 さいしょ
本当 ほんとう
大切 たいせつ
大丈夫 だいじょうぶ
理由 りゆう
意味 いみ
問題 もんだい
答え こたえ
物語 ものがたり
小説 しょうせつ
本 ほん
写真 しゃしん
文字 もじ
会話 かいわ
笑顔 えがお
約束 やくそく
愛 あい
恋 こい
好き すき
嫌い きらい
振り返 ふりかえ
呟 つぶや
瞑 つむ めい
笑 わら え
待 ま
言 い
思 おも
帰 かえ
歩 ある
向 む
見 み
聞 き
感じ かんじ
止め とめ やめ
静 しず せい
嬉 うれ
楽 たの らく
悲 かな
寂 さび さみ
白髪 しらが はくはつ
爺 じい
毎度 まいど
立場 たちば
微 かす
切 せつ き
返事 へんじ
返答 へんとう
返信 へんしん
了解 りょうかい`;
 const norm=s=>String(s).normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).trim();
 const initial=()=>new Map(starter.split('\n').map(row=>{const [w,...r]=row.split(/\s+/);return [w,r.map(norm)];}));
 let words=initial();let custom=0;
 function load(text){const m=initial();let n=0;const add=(w,r)=>{if(typeof w!=='string'||!w.trim()||w.length>80)return;const arr=(Array.isArray(r)?r:String(r).split(/[\s,、|]+/)).map(norm).filter(x=>/^[\p{Script=Hiragana}ー]+$/u.test(x));if(!arr.length)return;m.set(w,[...new Set([...(m.get(w)||[]),...arr])]);n++;};if(text.trim().startsWith('{')){const o=JSON.parse(text);if(!o||Array.isArray(o)||typeof o!=='object')throw Error('JSON 형식 오류');for(const [w,r] of Object.entries(o))add(w,r);}else for(const line of text.split(/\r?\n/)){if(!line.trim()||line.startsWith('#'))continue;const [w,...r]=line.trim().split(/\s+/);add(w,r);}if(!n)throw Error('유효한 단어가 없습니다.');words=m;custom=n;return n;}
 function classify(r,h){if(!h?.certain||r.score!==null&&r.score<.75||r.split)return 'review';const rd=norm(r.text),rs=words.get(h.word);if(!rs||!rd)return 'review';return rs.includes(rd)?'omit':'special-review';}
 return {norm,load,classify,count:()=>words.size,custom:()=>custom,reset:()=>{words=initial();custom=0;}};
})();

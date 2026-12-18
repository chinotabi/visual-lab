# Visual Lab Social｜東海道五十三次 v2.7

## 開き方
ZIPを解凍し、index.html を開いてください。images フォルダは index.html と同じ階層に配置します。GitHub Pagesへはこのフォルダの中身をそのまま配置できます。

## 画像
- 歌川広重「東海道五十三次」保永堂版（日本橋～三条大橋、55点）。
- Hood Museum of Art, Dartmouth College 所蔵、収蔵番号 PR.972.63.1–55。
- Wikimedia Commons各ファイルページのPublic Domain Mark 1.0を確認。画像の出典・収蔵番号・美術館の作品情報は image_manifest.json とHTMLの拡大鑑賞画面に収録。
- 画像はWikimedia Commonsの1280pxサムネイルから横幅1200pxに縮小し、WebP（品質86）に変換。作品のトリミングや色補正は行っていません。高解像度原画像は出典リンクから参照できます（ZIPにTIFF原画像は含みません）。
- images/landscape に道中の名画12点（本街道11点・脇街道1点）を収録。images/modern は後日追加用です。
- HTMLの画像は相対パス参照。初期表示で不要な画像は遅延読み込み。

出典カテゴリ：[Hood Museum of Art, Hōeidō edition](https://commons.wikimedia.org/wiki/Category:The_Fifty-three_Stations_of_the_T%C5%8Dkaid%C5%8D_(Hoeid%C5%8D_Edition,_Hood_Museum_of_Art))

## v2.1
- 宿場詳細を絵巻に合わせて再構成（額装された浮世絵、旧国・現住所、里程、宿場規模、史跡、現代交通）。
- 全55地点に鉄道のアクセス拠点・路線・宿場への行き方を収録。具体的なバス停などを確認した地点には参考リンクを付記しました。最寄り駅の厳密な距離計測、時刻表、運賃、IC情報は未収録です。
- 名物・現代写真の仮表示は詳細から一旦省略しました。

## v2.2 道中の名画
- 道中の風景画10ヶ所を、広重・北斎の実在する別作品で収録（保永堂版55点は維持）。原画を忠実に表示するため切り抜き・色補正はせず、WebPに縮小変換。長辺最大1600px。
- 各作品の画像ページ、作者、所蔵機関、利用条件を拡大表示および landscape_manifest.json に収録。出典画像はリンク先で確認可。
- 著作権確認日：2026年12月18日。北斎1849年没、広重1858年没。日本の著作権保護期間は満了。画像はWikimedia Commonsの各ファイルのライセンス表示・公開情報を確認し、CC0 1.0またはPublic Domainを選定。日本の保護期間は文化庁、国会図書館の案内参照。画像の出典を明示し、所蔵機関の推奨するクレジットにも配慮。
- 参考： [文化庁 著作権制度](https://www.bunka.go.jp/seisaku/chosakuken/seidokaisetsu/) / [Met Open Access](https://www.metmuseum.org/hubs/open-access) / [Commons PD-Art](https://commons.wikimedia.org/wiki/Template:PD-Art) / [国立国会図書館 転載](https://www.ndl.go.jp/help/utilizing)
- 権太坂、箱根、鈴鹿峠など、画題と挿入地点が完全に同一と断定できない作品には、範囲や違いの説明を付記。
- GitHubで既存のv2.1から更新する場合は index.html、README.md、landscape_manifest.json、images/landscape/ の10点を追加・上書き。既存 images/ukiyoe/ は変更不要。

## v2.3
- 日本橋・三条大橋の鑑賞ポイントを補完。55作品すべてに短い作品解説を収録。
- 薩埵峠・今切の渡し・七里の渡しの道中案内に地形、江戸の旅、現代の見どころを追加。参考資料を追記。数値のない標高・勾配グラフは追加していません。
- フッターの内部ファイル名を読者向け表現に修正。未使用の画像プレースホルダーと規模凡例のCSSのみ削除し、他のCSSは維持。
- v2.2からGitHubを更新する場合は index.html の上書きのみで表示に反映されます（README.md は任意更新）。画像・画像マニフェスト変更なし。

## v2.4
- スマートフォンの詳細画面と浮世絵拡大画面を、左右各12px余白で中央配置。従来の下から開く形式は維持。
- 日本橋・三条大橋の起終点カードを横長の角丸に変更。浮世絵の幅と揃え、説明が折り返されても切れないように調整。
- v2.3からのGitHub更新は index.html の上書きのみで反映（README.mdは任意）。画像・画像マニフェスト・データの変更なし。

## v2.5
- 宿場規模による浮世絵の幅の差を廃止。全53宿の浮世絵カードを左右の列いっぱいに表示し、画題・鑑賞ポイントの文字と余白も統一。起終点と道中の名画は既存レイアウトを維持。宿場情報カードの規模表現は変更なし。
- ページ末尾の全参考資料・画像出典・利用条件をネイティブdetailsで折りたたみ（初期状態は閉じる）。出典・注記は削除せず、開いて閲覧可能。
- v2.4からのGitHub更新は index.html の上書きのみで反映（README.mdは任意）。画像・画像マニフェスト・データの変更なし。


## v2.6
- 権太坂と箱根八里の名画を、広重の「保土ヶ谷」（狂歌入東海道）と「はこね 山中夜行の図」に差し替え。
- 御油の姫街道合流点に「御油 本野が原本坂ごへ」（脇街道の名画）、草津〜大津に「近江八景 瀬田夕照」を追加。鈴鹿峠の見出しは清滝観音を含む名称へ調整。
- 琵琶湖、江の島（参詣道の先）、潮見坂、豊川、間の宿有松、木曽三川河口域、逢坂山の簡易SVGを追加。御油の松並木・天竜川・矢作川の既存描画は維持。模式図は方角・縮尺非準拠。
- 公開画像の利用条件を2026年12月18日に確認。MetのJP70・JP49はCC0、箱根はCommonsのPublic Domain Mark、御油はMK&GのPublic Domain Mark。JP70と御油は作品外の撮影チャートのみ除去。作品部分は切り抜かず、色補正なしでWebP変換。
- v2.5からのGitHub更新：index.html、landscape_manifest.json、README.md、images/landscape/02_gontazaka.webp、03_hakone.webp、11_himekaido.webp、12_seta.webp を上書き・追加。既存保永堂版55点は変更不要。

## v2.7
- 全幅の道中案内（琵琶湖・瀬田の唐橋）にも案内見出しと本文のCSSを適用。既定のdd字下げを解除し、スマホの文字サイズと余白を他の鑑賞ポイントと統一。
- v2.6からの更新は index.html の上書きのみで反映（README.mdは任意）。画像・データは変更なし。

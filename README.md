# 一生一存摺　-LWFSS-

**閱讀時光手記** — 為每本書記下閱讀時數同感想，讓光陰一頁一頁，安靜地累積。

[![入場畫面](assets/screenshots/entrance-open.jpg)](https://tlc-cmyk.github.io/reading-folio/)

**線上使用：** [https://tlc-cmyk.github.io/reading-folio/](https://tlc-cmyk.github.io/reading-folio/)

入場動畫（文字慢慢出現，之後立體書打開）：

![入場動畫](assets/screenshots/entrance.gif)

## 這是什麼

「一生一存摺」是一本放喺瀏覽器裡嘅閱讀手記。你可以為每本書登記每一次閱讀——用即時計時，或者之後手動補記——再寫低備註或者感想。時數會按書同總數累積，所有資料只會留喺你呢部裝置，無需註冊，亦冇後端。

## 功能

- **華麗入場**：標題逐字淡入，然後一本封面燙金嘅立體書慢慢打開；可以按住封面提早翻開，打開之後按右下頁角可以再翻一頁。回訪唔會強迫再看完整動畫，書架右上角有「再看入場動畫」。
- **書架**：加入書本（書名、可選作者、封面顏色），睇每本同全部嘅累積時數。
- **計時閱讀**：一鍵開始／暫停／完成；中途重整頁面亦會繼續計時。
- **手動登記**：以小時、分鐘或者快捷時間（15／25／45 分鐘、1 小時）補記，並可改日期時間。
- **備註／感想**：每一次閱讀都可以寫低一段文字，之後可以返去重讀、修改或者刪除。
- **編輯同刪除**：書本同單次記錄都可以改或者刪。
- **本地儲存**：全部寫入 `localStorage`，適合 GitHub Pages 呢類靜態網站。

## 畫面

<p>
  <img src="assets/screenshots/shelf-empty.jpg" alt="空書架" width="48%" />
  <img src="assets/screenshots/shelf.jpg" alt="書架上的書" width="48%" />
</p>

<p>
  <img src="assets/screenshots/session.jpg" alt="登記閱讀記錄" width="48%" />
  <img src="assets/screenshots/entrance-mobile.jpg" alt="流動版入場畫面" width="24%" />
</p>

## 本機運行

呢個係純靜態網站，用 ES modules，所以要用一個本機伺服器打開（唔好直接雙擊 `index.html`）。

```bash
git clone https://github.com/tlc-cmyk/reading-folio.git
cd reading-folio
python3 -m http.server 8080
```

然後喺瀏覽器打開 [http://127.0.0.1:8080/](http://127.0.0.1:8080/)。

## 技術

- 原生 HTML、CSS、JavaScript（無需建置步驟）
- [GSAP](https://gsap.com/) 負責入場字體、立體揭書同微動畫
- 字體：Noto Serif TC、Noto Sans TC、Cormorant Garamond；封面上嘅書用 LXGW WenKai TC（霞鶩文楷）
- 資料：瀏覽器 `localStorage`
- 發佈：GitHub Pages

如果系統開咗「減少動態效果」（`prefers-reduced-motion`），入場同過渡會改為即時顯示，唔會播放長動畫。

## 授權

[MIT](LICENSE) © 2026 Lap Cheung Tsao

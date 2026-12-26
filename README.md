# Nimbus

Плеер для SoundCloud на Windows: поиск, плейлисты, лайки, тексты песен и перенос плейлистов из Spotify. Неофициальный, с SoundCloud и Spotify не связан.

## Обновления

Приложение само читает `latest.json` из ветки `main` и качает оттуда файл `nimbus-*.asar`.

Чтобы выпустить версию: поднять `version` в `package.json`, выполнить `npm i`, затем `bash build/feed.sh "$PWD" "$PWD" "Что нового"` и отправить изменения в `main`.

Внутри используются hls.js (Apache 2.0) и шрифт Onest (OFL 1.1). Тексты песен берутся из LRCLIB.

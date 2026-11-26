# Pokédex de gatos para Android

O app usa os mesmos arquivos da versão web e abre a câmera ou o seletor de fotos do Android. As fichas e os itens ficam no IndexedDB privado do app.

O modelo de classificação do ML Kit vem dentro do APK. As missões que pedem uma xícara, um gato ou um novelo, por exemplo, usam os rótulos do modelo. A missão do ratinho aceita a categoria de brinquedo. Quando o classificador não identifica o alvo, a foto pode ser conferida manualmente.

## Compilar

Com JDK 17 ou 21, Gradle 8.13 e o SDK Android 36 instalado, rode `gradle assembleDebug` neste diretório. O APK de teste fica em `build/outputs/apk/debug/`. O app requer Android 6 ou posterior e um Android System WebView atualizado.

# Moneta

Moneta is a native Android app for discovering the companies behind everyday objects and exploring tokenized stocks on Solana.

## Judge quickstart

Use Moneta on Android with a Mobile Wallet Adapter-compatible wallet. Demo works with a zero-balance wallet.

1. Open **Settings ? Network** and choose **Demo**.
2. Open **Jar** and connect your wallet. Return to **Scan** and tap **Try a sample photo**. If the scan service is unavailable, tap **View saved sample result**.
3. Under Apple, tap **Review $5 demo buy**, then **Review demo amount** and **Sign Demo message**. Approve the message in your wallet.
4. Tap **View Jar** on the receipt to see your simulated Apple holding.

The Mobile Wallet Adapter signature authorizes a local simulation. Demo needs no funds and sends no transaction. [Android judge path screenshots](docs/evidence/T5/judge-path.md)

## Scan privacy

When Scan is enabled, Moneta sends the photo through its proxy to Google's Gemini API for visual analysis. On the Gemini API free tier, Google may use scan photos and other inputs to improve its products. Avoid scanning photos that contain sensitive, confidential, or personal information. [Gemini API Additional Terms of Service](https://ai.google.dev/gemini-api/terms)

# Moneta release screenshots

Captured December 10, 2026 from the signed universal APK built from `de3a51e`, on the separate Android QA emulator. All six PNGs are 1080 × 1920 and below 3 MB. They were captured at the emulator's 9:16 display size. [Solana Mobile preview requirements](https://docs.solanamobile.com/dapp-store/listing-page-guidelines#screenshots)

| Preview                                       | What it shows                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| [Saved scan with AAPL tag](01-saved-scan.png) | The bundled Apple photo and the visible saved-example label.                            |
| [$5 Demo review](02-demo-review.png)          | The current CoinGecko token price, simulated amount and fee-free wallet-message action. |
| [Demo receipt](03-demo-receipt.png)           | The simulated holding recorded after one off-chain Fake Wallet signature.               |
| [First Jar holding](04-jar.png)               | A $5 simulated Apple holding before weekly plan setup.                                  |
| [Explore](05-explore.png)                     | The live catalog, 7-day price changes and Solana buyability.                            |
| [QQQ fund details](06-etf.png)                | Expense ratio, fund data date and sector allocation.                                    |

The saved result was opened with the emulator offline. The network was restored afterward for CoinGecko market data and wallet verification. This session made zero live `/scan` calls and did not measure the live judge path.

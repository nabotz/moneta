# Example scan responses

These were captured from the local scan handler with Gemini 3.1 Flash-Lite. Live market credentials were absent, so the quotes are null.

## Apple iPhones

phone-apple-01 by Pang Kakit (CC BY-SA 4.0). [Source photo](https://commons.wikimedia.org/wiki/File:Iphone_back.jpg)

```json
{
  "data": {
    "scanId": "c41c0202-3e6a-45df-a7ab-0770fb266304",
    "seen": [
      {
        "label": "Apple iPhone 6s gold",
        "confidence": 0.98
      },
      {
        "label": "Apple iPhone 6 Plus silver",
        "confidence": 0.98
      },
      {
        "label": "Apple iPhone 6s rose gold",
        "confidence": 0.98
      }
    ],
    "companies": [
      {
        "assetId": "apple",
        "symbol": "AAPL",
        "name": "Apple",
        "relation": "brand-owner",
        "why": "The Apple logo and iPhone branding are clearly visible on the back of all three devices.",
        "confidence": 1,
        "quote": null
      }
    ]
  },
  "meta": {
    "attribution": "Data by CoinGecko API",
    "contractVersion": "1.0.0"
  }
}
```

## PlayStation 5 and DualSense controller

console-playstation-01 by Osh33m (CC BY-SA 4.0). [Source photo](https://commons.wikimedia.org/wiki/File:PlayStation_5_and_DualSense.jpg)

```json
{
  "data": {
    "scanId": "f1f96978-2c16-47d0-88cf-1c7979535440",
    "seen": [
      {
        "label": "PlayStation 5 console",
        "confidence": 1
      },
      {
        "label": "DualSense controller",
        "confidence": 1
      },
      {
        "label": "table",
        "confidence": 0.95
      },
      {
        "label": "curtain",
        "confidence": 0.9
      }
    ],
    "companies": [
      {
        "assetId": "sony-group",
        "symbol": "SONY",
        "name": "Sony Group",
        "relation": "brand-owner",
        "why": "The console and controller are branded PlayStation products, which are owned by Sony.",
        "confidence": 1,
        "quote": null
      }
    ]
  },
  "meta": {
    "attribution": "Data by CoinGecko API",
    "contractVersion": "1.0.0"
  }
}
```

## Unbranded ceramic cup

generic-mug-01 by Saif Selim (CC0). [Source photo](<https://commons.wikimedia.org/wiki/File:White_Ceramic_Cup_(28217866307).jpg>)

```json
{
  "data": {
    "scanId": "037b1ac5-19e9-45a4-a5c0-98c589a91c30",
    "seen": [
      {
        "label": "coffee cup",
        "confidence": 0.95
      },
      {
        "label": "mountain landscape",
        "confidence": 0.98
      },
      {
        "label": "fog",
        "confidence": 0.95
      },
      {
        "label": "ledge",
        "confidence": 0.85
      }
    ],
    "companies": [],
    "fallback": {
      "reason": "No specific company matched the catalog. Explore assets related to what the photo shows.",
      "assetIds": ["coca-cola", "pepsico", "starbucks"]
    }
  },
  "meta": {
    "attribution": "Data by CoinGecko API",
    "contractVersion": "1.0.0"
  }
}
```

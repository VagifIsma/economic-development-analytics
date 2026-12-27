# Economic Development Analytics

[Open the interactive atlas](https://vagifisma.github.io/economic-development-analytics/) · [Data snapshot](docs/data.json) · [Python pipeline](build.py)

Compare three economies from 1990 to 2024. The dashboard reads 29,368 observations for 217 economies from one static file. Move along the chart, use the keyboard slider, inspect the annual table or download your selection as CSV.

[![Real GDP growth in Azerbaijan, Türkiye and Kazakhstan](preview.png)](https://vagifisma.github.io/economic-development-analytics/)

## A comparison to try

Start with real GDP growth. In 2023, Türkiye and Kazakhstan had nearly identical growth rates (5.11% and 5.10%). Switch to consumer price inflation and compare the differences. Switch to the Gini index to see how sparse survey coverage changes what you can compare.

The snapshot is dated **5 June 2025**. The default comparison ends in 2023 because 2024 coverage is incomplete. Cards always show the selected end year. Chart lines stop at gaps, and blank CSV cells mean missing data. No interpolation or substitution of older observations is applied.

## Run locally

~~~sh
python -m http.server 8000 --directory docs --bind 127.0.0.1
~~~

Open [localhost](http://127.0.0.1:8000). The browser uses native JavaScript and SVG. No account, external chart service or database is required.

## Rebuild the dataset

Download and extract the five World Development Indicators exports below into one directory, keeping the original filenames. Use the same release date for all five. The GDP CSV archive supplies the country metadata. A newer release may revise historical values.

| Indicator | Input | Observations | Provider via World Bank |
| --- | --- | ---: | --- |
| [Real GDP growth](https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG) | XLS | 6,887 | World Bank and OECD national accounts |
| [GDP in current US dollars](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD) | CSV | 6,995 | World Bank and OECD national accounts |
| [Consumer price inflation](https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG) | CSV | 5,946 | IMF International Financial Statistics |
| [Life expectancy](https://data.worldbank.org/indicator/SP.DYN.LE00.IN) | XLS | 7,378 | UN Population Division and national statistical agencies |
| [Gini index](https://data.worldbank.org/indicator/SI.POV.GINI) | CSV | 2,162 | World Bank Poverty and Inequality Platform |

~~~sh
python -m pip install -r requirements.txt
python build.py path/to/extracted-exports
~~~

The builder filters out aggregates using the region field, joins observations by economy code and year, and rejects duplicate series, mixed release dates and non-finite numbers. Data arrays follow the years array in docs/data.json. The CSV download uses economy codes as headers and includes the indicator code and date range in its filename.

~~~mermaid
flowchart LR
  A[WDI CSV and XLS] --> B[Validate and align in Python]
  B --> C[Static JSON]
  C --> D[Browser filters]
  D --> E[SVG and annual table]
  D --> F[CSV export]
~~~

## Licensing

Original code is available under [MIT](LICENSE). Data is adapted from [World Bank World Development Indicators](https://databank.worldbank.org/source/world-development-indicators) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adaptation selects five indicators, removes aggregates, limits the period and converts the series to JSON. The providers do not endorse this project.

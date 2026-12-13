# Sources

Every series the simulation uses, fetched 2026-12-13 by `fetch.mjs` (keyless). Exact URLs, byte counts and sha256
hashes are in `raw/manifest.json`; `build.mjs` turns `raw/` into `series.json`. Raw files are gitignored (large,
reproducible). Nothing is spliced across sources.

## Verification of ids

The ids in the plan were unverified. What was checked:
- **BLS CPI rent.** BLS's flat files (download.bls.gov) refuse scripts unless the User-Agent carries a contact
  e-mail, so the series are taken from FRED's mirror. FRED keeps BLS's pre-2018 area codes (`CUURA422SEHA`), BLS now
  uses S-codes (`CUURS49BSEHA`); the BLS API rejects the A-codes. `build.mjs` compares the two through the BLS public
  API v1 for 2016–2025: 119 months per series, 0 differ, for San Francisco, Dallas, Detroit, Houston, Chicago and the
  South region.
- **FHFA metro HPI.** No FRED id was needed: FHFA's own all-metros file. FRED's `ATNHPIUS41860Q` (the plan's guess for
  San Francisco) does not exist; FHFA publishes divided metros only by division (`41884` San Francisco–San Mateo–
  Redwood City, not the whole MSA).
- **LAUS.** Ids `LAUMT` + state FIPS + CBSA + `00000003` confirmed against the BLS API v1. FRED does not mirror most of
  them under these ids (it uses e.g. `SANF806UR`).
- **Case-Shiller** ids confirmed on FRED (Houston and Austin have none).
- **Shiller data.** Yale's `ie_data.xls` was last saved 2023-09 and is an Excel file (no parser without a new
  dependency). The datahub.io copy (`core/s-and-p-500`) carries the same columns to 2026-12, with dividends to 2026-09.

## Series

| Use | Series / id | Provider and URL | Licence / terms | Notes |
|---|---|---|---|---|
| House price index per metro | FHFA HPI, all-transactions, metro (CBSA 41884, 19124, 19804, 26420, 16984, 17410, 12420) | FHFA, https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv | US government work, public domain | Quarterly, NSA; each quarter put on its middle month, log-linear between |
| Case-Shiller cross-check | `SFXRSA`, `DAXRSA`, `DEXRSA`, `CHXRSA`, `CEXRSA` | S&P Dow Jones Indices via FRED, https://fred.stlouisfed.org/graph/fredgraph.csv?id=… | S&P DJI copyright; cross-check only, not used in the model | Correlation of 12-month changes with FHFA 0.81–0.92 |
| Rent index per metro | CPI-U rent of primary residence, NSA: `CUURA422SEHA` (SF-Oakland-Hayward), `CUURA316SEHA` (Dallas-Fort Worth), `CUURA208SEHA` (Detroit), `CUURA318SEHA` (Houston), `CUURA207SEHA` (Chicago), `CUURA210SEHA` (Cleveland-Akron, ends 2017-12), `CUUR0300SEHA` (South), `CUUR0200SEHA` (Midwest) | BLS via FRED | US government work, public domain | Bimonthly before 1987 in SF, Dallas, Houston (interpolated); October 2025 not collected (shutdown, interpolated) |
| Price and rent levels (anchor) | Zillow ZHVI single-family, mid tier, smoothed SA (`Metro_zhvi_uc_sfr_tier_0.33_0.67_sm_sa_month`); ZORI single-family, smoothed (`Metro_zori_uc_sfr_sm_month`) | Zillow Research, https://files.zillowstatic.com/research/public_csvs/… | Zillow terms of use: free with attribution ("Zillow Research") | Annual mean of the anchor year sets dollar levels; indexes give change. ZORI starts 2015 |
| 30-year mortgage rate | `MORTGAGE30US` | Freddie Mac PMMS via FRED | Freddie Mac, attribution | Weekly → monthly mean |
| Share returns | S&P 500 monthly price (mean of daily closes) and trailing dividends | Robert Shiller's data as kept by datahub.io, https://datahub.io/core/s-and-p-500/r/data.csv | ODC-PDDL (datahub core) | Total return = (P_t + D_t/12)/P_{t−1}; ends 2026-09. Monthly averages smooth crashes slightly |
| Bonds / cash | `GS10`, `TB3MS` | Federal Reserve H.15 via FRED | public domain | Not used in stage 2 (textbook = all shares). 10-yr total return approximated with duration 7.5 (ASSUMED) |
| Inflation | `CPIAUCSL` | BLS via FRED | public domain | Real dollars; October 2025 interpolated |
| Unemployment | Metro LAUS rate, NSA: `LAUMT064186000000003` SF, `LAUMT481910000000003` Dallas, `LAUMT261982000000003` Detroit, `LAUMT482642000000003` Houston, `LAUMT171698000000003` Chicago, `LAUMT391741000000003` Cleveland (from 1994), `LAUMT481242000000003` Austin; national `UNRATE` before 1990 | BLS public API v1, https://api.bls.gov/publicAPI/v1/timeseries/data/ ; FRED for UNRATE | public domain | Used from stage 3 (job loss); in the data now |
| Property tax rate | ACS 2023 1-year B25103 (median real-estate taxes paid) / B25077 (median value), per MSA | Census table-based summary file, https://www2.census.gov/programs-surveys/acs/summary_file/2023/table-based-SF/data/1YRData/ | public domain | Ratio of medians, held constant over time. The Census API now needs a key; the summary files do not |
| Standard deduction (MFJ) 1975–2026, SALT cap | Form 1040 (1975–76, 1987, 1991–2025), Schedules A&B (1977–86, zero bracket amount), Form 1040 instructions (1988–90, 2010), Rev. Proc. 2025-32 (2026); Schedule A 2018 and 2025 for the SALT cap | IRS, https://www.irs.gov/pub/irs-prior/ and https://www.irs.gov/pub/irs-drop/rp-25-32.pdf | public domain | Text forms read with pdftotext; scanned 1975–1990 forms with macOS Vision OCR (`tools/ocr.swift`), each value matched to its sentence. 1975–76 = cap of the percentage deduction |
| Job-finding rate | `UEMPMEAN` (average weeks unemployed, ongoing spells) | BLS CPS via FRED | public domain | f = 4.345 / weeks. Length-biased upward (ongoing spells), so spells run long; hazard = u·f/(1−u) keeps the unemployed share at u |
| Owner distress check | `DRSFRMACBS` (single-family residential mortgages, 30+ days delinquent, all commercial banks) | Federal Reserve via FRED | public domain | Quarterly from 1991, national; comparison only, nothing tuned to it |
| Moves by age | CPS ASEC 2023, table 1 (mobility in the past year by age): moved to a different county / different state | Census, https://www2.census.gov/programs-surveys/demo/tables/geographic-mobility/2023/cps-2023/mig_01_2023_1yr.xlsx | public domain | Parsed with the system `unzip` (no xlsx package). One year (2023) used for every year |
| Start ages, income check | ACS 2023 1-year B25007 (tenure by age of householder: renters 25–34, 35–44), B19013 (median household income) | same summary files as B25103 | public domain | Ages set the start-age mix; income is only a check on the implied buyer income |
| Split rate | ACS 2023 1-year B12503 (divorced in the past 12 months, by sex) and B12001 (marital status) | same summary files | public domain | Refined divorce rate = women divorced last year / (now married + divorced last year), by state (no metro rows in the 1-year file): CA 1.36%, TX 1.52%, MI 1.35%, US 1.44% |
| Behaviour traits (stage 4) | SCF 2022 (Fed, Changes in U.S. Family Finances 2019–2022, https://www.federalreserve.gov/publications/files/scf23.pdf); SHED 2025 (Fed, Economic Well-Being of U.S. Households in 2025); Fidelity 401(k) 2008–09 exits (InvestmentNews coverage); Keys, Pope & Pope, Failure to Refinance, JFE 122(3) 2016; Kiefer, Kiefer & Mayock, FDIC CFR WP 2023-03; Freddie Mac refinance reports 2018–2024; Canner, Dynan & Passmore, Fed Bulletin Dec 2002; Bernstein & Koudijs, QJE 139(3) 2024 | as listed | public or academic | Each figure and how it is used is in params.mjs beside the parameter. Gathered by a research pass on 2026-12-13; Vanguard 2009 and Blundell et al. seen only through secondary coverage |
| UI duration | 26 weeks standard maximum of regular state unemployment insurance | US Department of Labor, state UI law comparison | public domain | Some states pay fewer weeks; extended benefits in recessions not modelled |
| Foreclosure timing | 12 CFR §1024.41(f): no first foreclosure filing until the borrower is more than 120 days delinquent | Regulation X (CFPB), eCFR | public domain | Rule since 2014, used for every year |
| Metro character | ACS 2023 1-year B25024 (units in structure), B25034 (year built) | same | public domain | Share detached, in 5+ and 20+ unit buildings, built 2000+ |

## Gaps and substitutes (not spliced, raised for the creator)

- **Cleveland:** BLS dropped the Cleveland-Akron CPI area in its 2018 geography revision; its rent index ends 2017-12.
  The only continuation is the Midwest region series. Cleveland is therefore not in the default metro set.
- **Austin:** no metro CPI rent index has ever existed; only the South region series covers it. Not in the default set.
- **Atlanta, Seattle** (looked at as alternatives): their monthly rent series have no observations 1987–1996.
- **Divisions:** FHFA's San Francisco, Dallas, Detroit and Chicago indexes are divisions (core counties); rent,
  unemployment, ACS and Zillow are the whole MSA.
- **Standard deduction history:** Tax Policy Center refuses scripts, so every year is read from the IRS's own
  prior-year forms instead (`irs-extract.mjs` → `tax-history.json`, URL and quoted sentence per year).

## Added after the audit (2026-12-13)

| Use | Source | Where |
|---|---|---|
| Layoffs scaled to degree holders | BLS CPS via FRED LNS14027662 (unemployment rate, bachelor's degree and higher, 25+), divided by UNRATE; 1992 on, the mean before | `fetch.mjs` → `national.baUnempRatio` |
| Waiting periods before buying again | Fannie Mae Selling Guide B3-5.3-07: 7 years after a foreclosure; 4 years after a pre-foreclosure sale or deed-in-lieu (used for a distress sale) | `params.mjs` lockout* |
| San Francisco property tax | California Constitution art. XIII A (Prop 13, 1978): 1% base plus local levies (SF about 1.15% of assessed value), assessed value up at most 2% a year, reset on purchase | `params.mjs` prop13* |
| Ceiling on other-spending cuts | HUD: housing cost above 50% of income is a severe cost burden | `params.mjs` severeBurden |
| Cash-out uses | Canner, Dynan & Passmore (2002), Federal Reserve Bulletin: about 11% to stocks and other investments, 26% to repaying other debt | `params.mjs` cashOutInvest, cashOutDebt |
| 60/40 check | FRED GS10, 10-year Treasury total return (duration 7.5), already in the build | `params.mjs` stockShare |
| Cast decisions (stage 5) | Meta-Llama-3-8B-Instruct (Meta, local Hugging Face cache) imported into Ollama at int4 as `rvb-llama3-8b`; prompts and replies in `cast.json` | `cast.mjs` |


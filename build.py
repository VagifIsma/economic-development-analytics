"""Build the static explorer from extracted World Development Indicators exports."""
import csv
import json
import math
import sys
from pathlib import Path

import xlrd

CODES = ['NY.GDP.MKTP.KD.ZG', 'NY.GDP.MKTP.CD', 'FP.CPI.TOTL.ZG',
         'SP.DYN.LE00.IN', 'SI.POV.GINI']
YEARS = list(range(1990, 2025))


def read_export(path):
    if path.suffix == '.xls':
        book = xlrd.open_workbook(str(path))
        sheet = book.sheet_by_index(0)
        date = xlrd.xldate_as_datetime(sheet.cell_value(1, 1), book.datemode)
        return date.date().isoformat(), [sheet.row_values(i) for i in range(3, sheet.nrows)]
    with path.open(encoding='utf-8-sig', newline='') as stream:
        rows = [r for r in csv.reader(stream) if r]
    return rows[1][1], rows[2:]


def build(root):
    metadata = next(root.rglob('Metadata_Country_API_NY.GDP.MKTP.CD*.csv'))
    with metadata.open(encoding='utf-8-sig', newline='') as f:
        countries = {r['Country Code']: r['TableName'] for r in csv.DictReader(f)
                     if r['Region'].strip()}
    series, dates = {}, set()
    for code in CODES:
        path, = [p for p in root.rglob(f'API_{code}_*.xls*') if p.suffix == '.xls'] + list(
            root.rglob(f'API_{code}_*.csv'))
        date, rows = read_export(path)
        dates.add(date)
        columns = [rows[0].index(str(year)) for year in YEARS]
        series[code] = {}
        for row in rows[1:]:
            if row[1] not in countries:
                continue
            if row[3] != code or row[1] in series[code]:
                raise ValueError(f'Unexpected series or duplicate for {row[1]}')
            values = [float(row[i]) if row[i] != '' else None for i in columns]
            if any(v is not None and not math.isfinite(v) for v in values):
                raise ValueError('Non-finite observation')
            series[code][row[1]] = values
        if set(series[code]) != set(countries):
            raise ValueError(f'Inconsistent coverage for {code}')
    date, = dates
    return dict(date=date, years=YEARS, countries=countries, series=series)


if __name__ == '__main__':
    data = build(Path(sys.argv[1]))
    target = Path(__file__).parent / 'docs' / 'data.json'
    target.write_text(json.dumps(data, separators=(',', ':'), sort_keys=True), encoding='utf8')
    print(data['date'], len(data['countries']), 'economies')
    for code, rows in data['series'].items():
        print(code, sum(v is not None for row in rows.values() for v in row), rows['AZE'][-3:])

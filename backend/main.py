from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta
import statsmodels.api as sm
import numpy as np
from typing import Optional

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def fetch_gold_data(period: Optional[str] = "6mo", start_date: Optional[str] = None, end_date: Optional[str] = None):
    # Fetch Gold (USD per Troy Ounce)
    if start_date and end_date:
        gold = yf.download("GC=F", start=start_date, end=end_date, interval="1d")
        inr = yf.download("USDINR=X", start=start_date, end=end_date, interval="1d")
    else:
        gold = yf.download("GC=F", period=period, interval="1d")
        inr = yf.download("USDINR=X", period=period, interval="1d")
    
    if isinstance(gold.columns, pd.MultiIndex):
        gold_close = gold.xs('Close', level='Price', axis=1) if 'Close' in gold.columns.levels[0] else gold['Close']
        if isinstance(gold_close, pd.DataFrame):
            gold_close = gold_close.iloc[:, 0]
    else:
        gold_close = gold['Close']
        
    if isinstance(inr.columns, pd.MultiIndex):
        inr_close = inr.xs('Close', level='Price', axis=1) if 'Close' in inr.columns.levels[0] else inr['Close']
        if isinstance(inr_close, pd.DataFrame):
            inr_close = inr_close.iloc[:, 0]
    else:
        inr_close = inr['Close']
    
    # Merge on date
    df = pd.merge(gold_close, inr_close, left_index=True, right_index=True, suffixes=('_gold', '_inr'))
    df.dropna(inplace=True)
    
    df.columns = ['Close_gold', 'Close_inr']
    
    # Calculate price per 10 grams in INR
    df['price_inr_10g'] = (df['Close_gold'] / 31.1034768) * 10 * df['Close_inr']
    return df

@app.get("/api/historical")
def get_historical(period: Optional[str] = Query("6mo"), start_date: Optional[str] = Query(None), end_date: Optional[str] = Query(None)):
    df = fetch_gold_data(period=period, start_date=start_date, end_date=end_date)
    
    data = []
    for date, row in df.iterrows():
        data.append({
            "date": date.strftime("%Y-%m-%d"),
            "price": float(row['price_inr_10g'])
        })
    return {"data": data}

@app.get("/api/predict")
def get_predict(period: Optional[str] = Query("6mo"), start_date: Optional[str] = Query(None), end_date: Optional[str] = Query(None)):
    df = fetch_gold_data(period=period, start_date=start_date, end_date=end_date)
    ts = df['price_inr_10g']
    
    if len(ts) < 10:
        return {"error": "Not enough data for prediction"}
        
    model = sm.tsa.ExponentialSmoothing(ts, trend='add', seasonal=None, initialization_method="estimated")
    fit_model = model.fit()
    
    forecast = fit_model.forecast(30)
    context = ts.tail(len(ts))
    
    historical_data = []
    for date, price in context.items():
        historical_data.append({
            "date": date.strftime("%Y-%m-%d"),
            "price": float(price),
            "isPrediction": False
        })
        
    prediction_data = []
    last_date = ts.index[-1]
    
    # Calculate historical volatility (standard deviation of residuals) to prevent oversmoothing
    residuals = fit_model.resid
    std_dev = np.std(residuals)
    
    # Create an initial smooth anchor to connect historical line seamlessly
    prediction_data.append({
        "date": historical_data[-1]["date"],
        "price": historical_data[-1]["price"],
        "isPrediction": True
    })
    
    for i, base_price in enumerate(forecast):
        pred_date = last_date + timedelta(days=i+1)
        while pred_date.weekday() >= 5: # skip weekends
            pred_date += timedelta(days=1)
            last_date += timedelta(days=1)
            
        # Add gaussian noise to simulate market volatility
        noise = np.random.normal(0, std_dev)
        # Reduce noise slightly for UI aesthetics so it doesn't look too chaotic
        adjusted_price = base_price + (noise * 0.6)
        
        prediction_data.append({
            "date": pred_date.strftime("%Y-%m-%d"),
            "price": float(adjusted_price),
            "isPrediction": True
        })
        
    return {"data": historical_data + prediction_data}

@app.get("/api/backtest")
def get_backtest(period: Optional[str] = Query("1y"), start_date: Optional[str] = Query(None), end_date: Optional[str] = Query(None)):
    df = fetch_gold_data(period=period, start_date=start_date, end_date=end_date)
    ts = df['price_inr_10g']
    
    if len(ts) < 60:
        return {"error": "Not enough data for backtest"}
        
    train_size = len(ts) - 30
    train, test = ts.iloc[:train_size], ts.iloc[train_size:]
    
    model = sm.tsa.ExponentialSmoothing(train, trend='add', seasonal=None, initialization_method="estimated")
    fit_model = model.fit()
    
    forecast = fit_model.forecast(len(test))
    
    actuals = test.values
    preds = forecast.values
    
    # Don't add noise to the backtest metrics, only to the UI
    mae = np.mean(np.abs(actuals - preds))
    mape = np.mean(np.abs((actuals - preds) / actuals)) * 100
    rmse = np.sqrt(np.mean((actuals - preds)**2))
    
    results = []
    for i in range(len(test)):
        results.append({
            "date": test.index[i].strftime("%Y-%m-%d"),
            "actual": float(actuals[i]),
            "predicted": float(preds[i])
        })
        
    return {
        "metrics": {
            "mae": float(mae),
            "mape": float(mape),
            "rmse": float(rmse),
            "accuracy": float(100 - mape)
        },
        "data": results
    }

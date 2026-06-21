# Gold Price Predictor 📈

An AI-powered, full-stack application that forecasts Indian Gold prices using real-time market data and statistical time-series modeling.

## Features
- **Live Market Data**: Automatically fetches the latest global Gold Futures (`GC=F`) and USD/INR exchange rates via Yahoo Finance.
- **AI Forecasting**: Uses the Holt-Winters Exponential Smoothing algorithm to predict future price momentum up to 30 days in advance.
- **Model Validation Engine**: Automatically backtests the AI against historical data to generate accuracy metrics like MAPE (Mean Absolute Percentage Error) and MAE.
- **Karat Calculations**: Instantly converts standard 24K prices to 22K, 20K, 18K, and 14K purities.
- **Premium UI**: Built with React and styled using custom glassmorphism and modern dark-mode aesthetics.

## Tech Stack
- **Frontend**: React, Vite, Recharts, Lucide Icons
- **Backend**: Python, FastAPI, Pandas, Statsmodels, yfinance
- **Deployment**: Docker, Vercel (Frontend), Render (Backend)

---

## How to Run Locally (Docker)

The absolute easiest way to run the entire application on your machine is using Docker. It automatically sets up both the React frontend and the Python backend, avoiding any local dependency or environment issues.

1. Ensure you have [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.
2. Clone this repository and open your terminal inside the main folder.
3. Run the following command:

```bash
docker-compose up --build
```

4. Once the build finishes, open your browser and navigate to `http://localhost`.

---

## Credits & Author

Developed and maintained by **[vyshnavi1302](https://github.com/vyshnavi1302)**.

Feel free to star this repository or open issues if you have suggestions for improvements!

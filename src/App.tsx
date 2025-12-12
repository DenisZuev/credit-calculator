import { useState, useEffect } from 'react'
import './App.css'

type Mode = 'payment' | 'term' | 'amount'

function App() {
  const [mode, setMode] = useState<Mode>('payment')
  
  // Inputs
  const [amount, setAmount] = useState<string>('')
  const [rate, setRate] = useState<string>('')
  const [term, setTerm] = useState<string>('')
  const [payment, setPayment] = useState<string>('')

  // Results
  const [resultPayment, setResultPayment] = useState<number | null>(null)
  const [resultTerm, setResultTerm] = useState<number | null>(null)
  const [resultAmount, setResultAmount] = useState<number | null>(null)
  const [totalAmount, setTotalAmount] = useState<number | null>(null)
  const [overpayment, setOverpayment] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const resetResults = () => {
    setResultPayment(null)
    setResultTerm(null)
    setResultAmount(null)
    setTotalAmount(null)
    setOverpayment(null)
    setError(null)
  }

  const handleModeChange = (newMode: Mode) => {
    setMode(newMode)
    setAmount('')
    // Keep rate as it is likely to be the same
    setTerm('')
    setPayment('')
    resetResults()
  }

  useEffect(() => {
    const calculate = () => {
        resetResults()
        const rateVal = parseFloat(rate)
        const r = rateVal / 100 / 12

        if (isNaN(rateVal) && rate !== '') {
            // Just return if invalid number but not empty (empty is handled by skipping calc)
             return
        }

        if (rateVal < 0) {
           setError('Процентная ставка не может быть отрицательной')
           return
        }

        if (mode === 'payment') {
          const s = parseFloat(amount)
          const n = parseFloat(term)

          if (!isNaN(s) && s > 0 && !isNaN(n) && n > 0 && !isNaN(rateVal)) {
            let p = 0;
            if (rateVal === 0) {
                p = s / n;
            } else {
                // P = S * (r * (1 + r)^n) / ((1 + r)^n - 1)
                p = s * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
            }
            
            const total = p * n
            
            setResultPayment(p)
            setTotalAmount(total)
            setOverpayment(total - s)
          }
        } else if (mode === 'term') {
          const s = parseFloat(amount)
          const p = parseFloat(payment)

          if (!isNaN(s) && s > 0 && !isNaN(p) && p > 0 && !isNaN(rateVal)) {
            let n = 0;
            if (rateVal === 0) {
                 n = s / p;
            } else {
                 // check if p is enough to cover interest
                if (p <= s * r) {
                    setError('Ежемесячный платёж должен покрывать проценты')
                    return
                }

                // n = log(P / (P - S * r)) / log(1 + r)
                n = Math.log(p / (p - s * r)) / Math.log(1 + r)
            }
            
            const roundedN = Math.ceil(n)
            const total = p * roundedN 
            
            setResultTerm(roundedN)
            setTotalAmount(total)
            setOverpayment(total - s)
          }
        } else if (mode === 'amount') {
          const p = parseFloat(payment)
          const n = parseFloat(term)

          if (!isNaN(p) && p > 0 && !isNaN(n) && n > 0 && !isNaN(rateVal)) {
            let s = 0;
            if (rateVal === 0) {
                s = p * n;
            } else {
                 // S = P / ( (r * (1 + r)^n) / ((1 + r)^n - 1) )
            s = p / ((r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1))
            }
            
            const total = p * n
            
            setResultAmount(s)
            setTotalAmount(total)
            setOverpayment(total - s)
          }
        }
    }
    calculate()
  }, [amount, rate, term, payment, mode])

  // Helper to format currency
  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 }).format(val)
  }

  return (
    <div className="container">
      <h1>Кредитный калькулятор</h1>
      
      <div className="tabs">
        <button className={`tab ${mode === 'payment' ? 'active' : ''}`} onClick={() => handleModeChange('payment')}>
          По сроку
        </button>
        <button className={`tab ${mode === 'term' ? 'active' : ''}`} onClick={() => handleModeChange('term')}>
          По платежу
        </button>
        <button className={`tab ${mode === 'amount' ? 'active' : ''}`} onClick={() => handleModeChange('amount')}>
          По сумме
        </button>
      </div>

      <div className="card">
        {mode === 'payment' && (
          <>
            <div className="form-group">
              <label>Сумма кредита (₽)</label>
              <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1000000" />
            </div>
            <div className="form-group">
              <label>Процентная ставка (% годовых)</label>
              <input type="number" min="0" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="15" />
            </div>
            <div className="form-group">
              <label>Срок кредита (месяцев)</label>
              <input type="number" min="1" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="36" />
            </div>
          </>
        )}

        {mode === 'term' && (
          <>
            <div className="form-group">
              <label>Сумма кредита (₽)</label>
              <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1000000" />
            </div>
            <div className="form-group">
              <label>Процентная ставка (% годовых)</label>
              <input type="number" min="0" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="15" />
            </div>
            <div className="form-group">
              <label>Желаемый ежемесячный платёж (₽)</label>
              <input type="number" min="0" value={payment} onChange={(e) => setPayment(e.target.value)} placeholder="30000" />
            </div>
          </>
        )}

        {mode === 'amount' && (
          <>
             <div className="form-group">
              <label>Ежемесячный платёж (₽)</label>
              <input type="number" min="0" value={payment} onChange={(e) => setPayment(e.target.value)} placeholder="30000" />
            </div>
            <div className="form-group">
              <label>Процентная ставка (% годовых)</label>
              <input type="number" min="0" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="15" />
            </div>
            <div className="form-group">
              <label>Срок кредита (месяцев)</label>
              <input type="number" min="1" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="36" />
            </div>
          </>
        )}

        {error && <div className="error">{error}</div>}

        {(resultPayment !== null || resultTerm !== null || resultAmount !== null) && !error && (
          <div className="results">
            {mode === 'payment' && (
              <div className="result-row">
                <span>Ежемесячный платёж:</span>
                <span className="result-value">{resultPayment ? formatMoney(resultPayment) : '-'}</span>
              </div>
            )}
            {mode === 'term' && (
               <div className="result-row">
                <span>Срок кредита:</span>
                <span className="result-value">{resultTerm} мес.</span>
              </div>
            )}
             {mode === 'amount' && (
               <div className="result-row">
                <span>Максимальная сумма кредита:</span>
                <span className="result-value">{resultAmount ? formatMoney(resultAmount) : '-'}</span>
              </div>
            )}

            <div className="result-row">
              <span>Общая сумма выплат:</span>
              <span className="result-value">{totalAmount ? formatMoney(totalAmount) : '-'}</span>
            </div>
            <div className="result-row">
              <span>Переплата:</span>
              <span className="result-value">{overpayment ? formatMoney(overpayment) : '-'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App

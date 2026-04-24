// DashboardExample.tsx
import React from 'react'
import {
  ResponsiveContainer, LineChart, Line, CartesianGrid, Tooltip, XAxis, YAxis,
  BarChart, Bar
} from 'recharts'

const currency = (v:number)=> v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

type Props = {
  series: { day:string; revenue:number; investment:number }[]
  origens: { label:string; valor:number }[]
}

export default function DashboardExample({series,origens}:Props) {
  return (
    <div className="grid grid-cols-12 gap-4">
      {/* KPIs */}
      <div className="col-span-12 md:col-span-4 kpi">
        <div className="label">Investimento</div>
        <div className="value">{currency(12540)}</div>
        <div className="trend" style={{color:'#22C55E'}}>↑ 15.2% vs mês anterior</div>
      </div>
      <div className="col-span-12 md:col-span-4 kpi">
        <div className="label">Faturamento</div>
        <div className="value">{currency(75120.5)}</div>
        <div className="trend" style={{color:'#22C55E'}}>↑ 22.8% vs mês anterior</div>
      </div>
      <div className="col-span-12 md:col-span-4 kpi">
        <div className="label">ROAS</div>
        <div className="value">5.99x</div>
        <div className="trend" style={{color:'#22C55E'}}>↑ 7.6% vs mês anterior</div>
      </div>

      {/* Gráfico principal */}
      <div className="col-span-12 md:col-span-7 mf-card p-5">
        <h3 className="text-lg font-semibold mb-1">Faturamento vs Investimento</h3>
        <p className="text-sm opacity-70 mb-3">Últimos 7 dias</p>
        <div style={{width:'100%', height:320}}>
          <ResponsiveContainer>
            <LineChart data={series}>
              <CartesianGrid className="chart-grid" strokeDasharray="3 3"/>
              <XAxis dataKey="day" />
              <YAxis tickFormatter={v=>currency(v as number)}/>
              <Tooltip
                contentStyle={{background:'#121317', border:'1px solid var(--border)', borderRadius:12}}
                formatter={(v:any)=>currency(Number(v))}
              />
              <Line type="monotone" dataKey="revenue" name="Faturamento" stroke="#22C55E" strokeWidth={2} dot={{ fill: '#22C55E', strokeWidth: 2, r: 4 }}/>
              <Line type="monotone" dataKey="investment" name="Investimento" stroke="#EF4444" strokeWidth={2} dot={{ fill: '#EF4444', strokeWidth: 2, r: 4 }}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Barras por origem */}
      <div className="col-span-12 md:col-span-5 mf-card p-5">
        <h3 className="text-lg font-semibold mb-1">Vendas por Origem</h3>
        <p className="text-sm opacity-70 mb-3">Fontes de tráfego</p>
        <div style={{width:'100%', height:320}}>
          <ResponsiveContainer>
            <BarChart data={origens} layout="vertical" barCategoryGap={10}>
              <XAxis type="number"/>
              <YAxis type="category" dataKey="label"/>
              <Tooltip
                contentStyle={{background:'#121317', border:'1px solid var(--border)', borderRadius:12}}
                formatter={(v:any)=>currency(Number(v))}
              />
              <Bar dataKey="valor" radius={[8,8,8,8]} fill="#ED0E8B"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
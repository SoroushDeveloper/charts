"use client";

import React from 'react'
import Chart, {RawPoint} from '@/src/components/Chart'
import data from '@/src/data/data.json' // ensure JSON import is allowed in your setup

export default function Page() {

    const charts = data as { title: string; data: RawPoint[] }[]

    return (
        <main className="p-5 space-y-5">
            {charts.map((c, i) => (
                <section key={i} className="bg-white dark:bg-zinc-900 p-5 rounded-xl shadow-2xl">
                    <h2 className="text-lg font-semibold mb-2">
                        {c.title}
                    </h2>
                    <Chart rawData={c.data}/>
                </section>
            ))}
        </main>
    )
}

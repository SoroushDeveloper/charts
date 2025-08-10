import {RawPoint} from "@/src/components/Chart";

export type ChartProps = {
    rawData: RawPoint[]
    height?: number
    margin?: { top: number; right: number; bottom: number; left: number }
    colors?: [string, string, string]
}
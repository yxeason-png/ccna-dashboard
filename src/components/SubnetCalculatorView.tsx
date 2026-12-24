import React, { useState, useEffect } from 'react';
import {
  calcSubnetData,
  genNetQ,
  genHostsQ,
  genMaskQ,
  genSameNetQ,
  genSummaryQ,
  SubnetQuestionData,
  bin8
} from '../utils/quizUtils';
import { CheckCircle2, XCircle, RotateCcw, ArrowRight } from 'lucide-react';
import { SafeRichText } from './SafeRichText';

export const SubnetCalculatorView: React.FC = () => {
  const [ipInput, setIpInput] = useState<string>('192.168.1.77');
  const [cidrInput, setCidrInput] = useState<number>(24);
  const [calcResult, setCalcResult] = useState<ReturnType<typeof calcSubnetData>>(null);

  const [qType, setQType] = useState<'net' | 'hosts' | 'mask' | 'same' | 'summary'>('net');
  const [currentQ, setCurrentQ] = useState<SubnetQuestionData | null>(null);
  const [userAnswer, setUserAnswer] = useState<boolean | number | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [sOk, setSOk] = useState<number>(0);
  const [sNg, setSNg] = useState<number>(0);

  useEffect(() => {
    const res = calcSubnetData(ipInput, cidrInput);
    setCalcResult(res);
  }, [ipInput, cidrInput]);

  const generateNewQuestion = (type = qType) => {
    const gens = {
      net: genNetQ,
      hosts: genHostsQ,
      mask: genMaskQ,
      same: genSameNetQ,
      summary: genSummaryQ
    };
    const fn = gens[type] || genNetQ;
    setCurrentQ(fn());
    setUserAnswer(null);
    setIsAnswered(false);
  };

  useEffect(() => {
    generateNewQuestion(qType);
  }, [qType]);

  const handleAnswer = (ans: boolean | number) => {
    if (!currentQ || isAnswered) return;
    setUserAnswer(ans);
    setIsAnswered(true);

    const isCorrect = ans === currentQ.answer;
    if (isCorrect) {
      setSOk(prev => prev + 1);
    } else {
      setSNg(prev => prev + 1);
    }
  };

  const handleResetScore = () => {
    setSOk(0);
    setSNg(0);
  };

  const totalDrills = sOk + sNg;
  const drillAccuracy = totalDrills > 0 ? Math.round((sOk / totalDrills) * 100) : 0;

  const renderColoredBinary = (binArr: string[], cidr: number) => {
    let bitCount = 0;
    return binArr.map((octet, octIdx) => (
      <React.Fragment key={octIdx}>
        {octIdx > 0 && <span className="text-slate-600 mx-1">.</span>}
        {octet.split('').map((bit, bitIdx) => {
          const isNetBit = bitCount < cidr;
          bitCount++;
          return (
            <span
              key={bitIdx}
              className={`font-mono font-semibold ${
                isNetBit ? 'text-sky-400' : 'text-slate-500'
              }`}
            >
              {bit}
            </span>
          );
        })}
      </React.Fragment>
    ));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="pb-5 border-b border-slate-800">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
          IPv4 子網速算與動態演練
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          即時拆解二進位網路與主機位元、VLSM 遮罩換算與 5 大必考題型反覆練習
        </p>
      </div>

      {/* Tool 1: IPv4 Subnetting Calculator */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">IPv4 子網計算機</h2>
          <span className="text-xs text-slate-400 font-mono">支援 /8 – /32 與 RFC 3021 (/31)</span>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-400 block mb-1.5">
              IPv4 位址
            </label>
            <input
              type="text"
              value={ipInput}
              onChange={e => setIpInput(e.target.value)}
              placeholder="例如 192.168.1.77"
              className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400 block mb-1.5">
              前綴長度 (CIDR)
            </label>
            <select
              value={cidrInput}
              onChange={e => setCidrInput(Number(e.target.value))}
              className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 focus:outline-none focus:border-sky-500"
            >
              {Array.from({ length: 25 }, (_, i) => i + 8).map(c => (
                <option key={c} value={c}>
                  /{c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results */}
        {calcResult ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-md bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block mb-1">網路位址 (Network ID)</span>
                <span className="font-mono text-sm font-bold text-sky-400">
                  {calcResult.netStr}/{calcResult.cidr}
                </span>
                {calcResult.isNet && (
                  <span className="block mt-0.5 text-[11px] text-amber-400">
                    輸入位址即為網路起點
                  </span>
                )}
              </div>

              <div className="p-3 rounded-md bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block mb-1">子網路遮罩 / Wildcard</span>
                <span className="font-mono text-sm font-bold text-slate-100">
                  {calcResult.maskStr}
                </span>
                <span className="text-slate-500 text-[11px] font-mono block mt-0.5">
                  Wildcard: {calcResult.wildStr}
                </span>
              </div>

              <div className="p-3 rounded-md bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block mb-1">廣播位址 (Broadcast ID)</span>
                <span className="font-mono text-sm font-bold text-rose-400">
                  {calcResult.bcStr}
                </span>
                {calcResult.isBc && (
                  <span className="block mt-0.5 text-[11px] text-rose-400">
                    輸入位址為廣播位址，不可配給主機
                  </span>
                )}
              </div>

              <div className="p-3 rounded-md bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block mb-1">可用主機範圍 (Usable Range)</span>
                <span className="font-mono text-xs font-semibold text-slate-200">
                  {calcResult.firstIpStr} – {calcResult.lastIpStr}
                </span>
              </div>

              <div className="p-3 rounded-md bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block mb-1">可用主機數 (Usable Hosts)</span>
                <span className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                  {calcResult.usableHosts.toLocaleString()} 台
                </span>
                {calcResult.cidr === 31 && (
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    RFC 3021 點對點鏈路（不扣減網廣位址）
                  </span>
                )}
              </div>

              <div className="p-3 rounded-md bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block mb-1">IP 屬性與分類</span>
                <span className="text-xs font-semibold text-amber-400">
                  {calcResult.classification.label}
                </span>
              </div>
            </div>

            {/* Binary Visualization Box */}
            <div className="rounded-md bg-slate-950 border border-slate-800 p-4 font-mono text-xs leading-loose">
              <div className="text-slate-400 mb-2 font-sans font-medium">
                二進位對齊檢視（<span className="text-sky-400">藍色</span> = 網路位元，
                <span className="text-slate-500">灰色</span> = 主機位元）
              </div>
              <div className="overflow-x-auto">
                <div>
                  <span className="text-slate-500 inline-block w-14">IP :</span>
                  {renderColoredBinary(calcResult.parts.map(bin8), calcResult.cidr)}
                </div>
                <div>
                  <span className="text-slate-500 inline-block w-14">Mask :</span>
                  {renderColoredBinary(
                    [
                      (calcResult.maskInt >>> 24) & 255,
                      (calcResult.maskInt >>> 16) & 255,
                      (calcResult.maskInt >>> 8) & 255,
                      calcResult.maskInt & 255
                    ].map(bin8),
                    calcResult.cidr
                  )}
                </div>
                <div className="border-t border-slate-800 my-1 pt-1">
                  <span className="text-slate-500 inline-block w-14">Net :</span>
                  {renderColoredBinary(
                    [
                      (calcResult.netInt >>> 24) & 255,
                      (calcResult.netInt >>> 16) & 255,
                      (calcResult.netInt >>> 8) & 255,
                      calcResult.netInt & 255
                    ].map(bin8),
                    calcResult.cidr
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-rose-400">
            請輸入合法的四位元組 IPv4 位址（例如 10.1.2.3 或 172.16.5.10）。
          </div>
        )}
      </div>

      {/* Tool 2: Dynamic Subnetting Practice Engine */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Subnetting 5 大經典題型動態演練</h2>
            <p className="text-xs text-slate-400 mt-0.5">無限隨機出題，強化考場手算速度</p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="text-slate-400">
              對 <strong className="text-emerald-400">{sOk}</strong> · 錯{' '}
              <strong className="text-rose-400">{sNg}</strong> · 正確率{' '}
              <strong className="text-sky-400">{totalDrills > 0 ? `${drillAccuracy}%` : '—'}</strong>
            </span>
            <button
              onClick={handleResetScore}
              className="p-1 rounded border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              title="重設答題統計"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 5 Types Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'net', label: '1. 網路位址判定' },
            { id: 'hosts', label: '2. 可用主機數' },
            { id: 'mask', label: '3. 需求求遮罩' },
            { id: 'same', label: '4. 同子網判定' },
            { id: 'summary', label: '5. 路由彙總' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setQType(t.id as 'net' | 'hosts' | 'mask' | 'same' | 'summary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                qType === t.id
                  ? 'border-sky-500 bg-sky-500/15 text-sky-400 font-semibold'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Question Area */}
        {currentQ && (
          <div className="rounded-md border border-slate-800 bg-slate-950/60 p-5">
            <div className="text-sm font-semibold text-slate-100 leading-relaxed mb-4">
              {currentQ.q}
            </div>

            {currentQ.type === 'yn' ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  disabled={isAnswered}
                  onClick={() => handleAnswer(true)}
                  className={`flex-1 py-2.5 px-4 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    isAnswered && currentQ.answer === true
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : isAnswered && userAnswer === true && currentQ.answer !== true
                      ? 'border-rose-500 bg-rose-500/15 text-rose-300'
                      : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-700'
                  }`}
                >
                  是 (Yes，為網路位址 / 同一子網)
                </button>

                <button
                  disabled={isAnswered}
                  onClick={() => handleAnswer(false)}
                  className={`flex-1 py-2.5 px-4 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                    isAnswered && currentQ.answer === false
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : isAnswered && userAnswer === false && currentQ.answer !== false
                      ? 'border-rose-500 bg-rose-500/15 text-rose-300'
                      : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-700'
                  }`}
                >
                  不是 (No)
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQ.options?.map((opt, optIdx) => {
                  let optStyle = 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-700';
                  if (isAnswered) {
                    if (optIdx === currentQ.answer) {
                      optStyle = 'border-emerald-500 bg-emerald-500/15 text-emerald-300 font-semibold';
                    } else if (userAnswer === optIdx) {
                      optStyle = 'border-rose-500 bg-rose-500/15 text-rose-300';
                    } else {
                      optStyle = 'border-slate-800 bg-slate-950 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      disabled={isAnswered}
                      onClick={() => handleAnswer(optIdx)}
                      className={`p-3 rounded-md border text-left text-xs font-mono transition-colors cursor-pointer ${optStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {isAnswered && (
              <div className="mt-4 pt-4 border-t border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {userAnswer === currentQ.answer ? (
                      <span className="text-emerald-400 flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" /> 答對
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center gap-1.5">
                        <XCircle className="h-4 w-4" /> 答錯，請對照下方速算步驟
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => generateNewQuestion(qType)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-600 text-xs font-medium text-white hover:bg-sky-500 transition-colors cursor-pointer"
                  >
                    <span>下一題</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <SafeRichText
                  className="rounded-md bg-slate-900 border border-slate-800 p-3 text-xs leading-relaxed text-slate-300"
                  text={currentQ.explain}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

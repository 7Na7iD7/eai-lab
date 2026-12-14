import { QUIZ } from '../quiz-data'

export function Quiz({
  ans,
  setAns,
}: {
  ans: Record<number, number>
  setAns: (a: Record<number, number>) => void
}) {
  const score = Object.keys(ans).filter((i) => ans[Number(i)] === QUIZ[Number(i)].a).length
  return (
    <div className="card">
      <h3>
        آزمون انتخاب معماری ({score}/{QUIZ.length})
      </h3>
      {QUIZ.map((q, qi) => (
        <div key={qi} className="quiz">
          <div>{q.q}</div>
          {q.o.map((o, oi) => {
            const picked = ans[qi] === oi
            const done = ans[qi] !== undefined
            return (
              <button
                key={oi}
                className={`opt ${done && oi === q.a ? 'right' : picked ? 'wrong' : ''}`}
                disabled={done}
                onClick={() => setAns({ ...ans, [qi]: oi })}
              >
                {o}
              </button>
            )
          })}
          {ans[qi] !== undefined && <div className="note">{q.why}</div>}
        </div>
      ))}
    </div>
  )
}

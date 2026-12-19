// Importance score → label and colour
const IMPORTANCE_META = {
  5: { label: 'Very High', color: 'bg-red-100 text-red-700 border-red-200' },
  4: { label: 'High',      color: 'bg-orange-100 text-orange-700 border-orange-200' },
  3: { label: 'Moderate',  color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  2: { label: 'Low',       color: 'bg-blue-100 text-blue-700 border-blue-200' },
  1: { label: 'Very Low',  color: 'bg-gray-100 text-gray-500 border-gray-200' },
}

function TopicCard({ topic }) {
  const importance = IMPORTANCE_META[topic.importance] || IMPORTANCE_META[3]

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">

      {/* Header row */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <h2 className="text-base font-semibold text-slate-800 leading-snug flex-1">{topic.title}</h2>
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full border whitespace-nowrap ${importance.color}`}>
          ★ {importance.label}
        </span>
      </div>

      {/* Tags row — GS Papers */}
      <div className="flex flex-wrap gap-1.5">
        {topic.gsPapers?.map((gs) => (
          <span key={gs} className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-medium">
            {gs}
          </span>
        ))}
        {topic.subjects?.map((sub) => (
          <span key={sub} className="text-xs bg-slate-50 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-full">
            {sub}
          </span>
        ))}
      </div>

      {/* Prelims / Mains / Essay badges */}
      <div className="flex gap-2 flex-wrap">
        {topic.prelims && (
          <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded font-medium">Prelims</span>
        )}
        {topic.mains && (
          <span className="text-xs bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded font-medium">Mains</span>
        )}
        {topic.essay && (
          <span className="text-xs bg-pink-50 text-pink-700 border border-pink-200 px-2 py-0.5 rounded font-medium">Essay</span>
        )}
      </div>

      {/* Why important */}
      {topic.reason && (
        <p className="text-xs text-slate-500 italic border-l-2 border-indigo-300 pl-3">{topic.reason}</p>
      )}

      {/* Sections */}
      <div className="space-y-3">
        {topic.sections?.map((section, i) => (
          <div key={i}>
            <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">{section.heading}</h3>
            <ul className="space-y-1">
              {section.points?.map((point, j) => (
                <li key={j} className="flex items-start gap-2 text-sm text-slate-600">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* One-line summary */}
      {topic.oneLineSummary && (
        <div className="pt-3 border-t border-gray-100">
          <p className="text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Summary: </span>
            {topic.oneLineSummary}
          </p>
        </div>
      )}
    </div>
  )
}

export default function AnalysisResults({ result, title = 'UPSC Topics' }) {
  if (!result) return null

  return (
    <div className="w-full max-w-3xl mt-10 mb-16 space-y-4">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-slate-700">
          {title}
        </h2>
        <span className="text-xs bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full font-medium">
          {result.totalTopics} topics found
        </span>
      </div>

      {result.data?.topics?.map((topic, i) => (
        <TopicCard key={i} topic={topic} />
      ))}
    </div>
  )
}

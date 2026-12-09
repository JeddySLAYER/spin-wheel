import History from '../components/History/History.jsx'
import { useWheelStore } from '../context/WheelContext.jsx'

export default function HistoryPage() {
  const { drawHistory, changeLog, savedConfigurations } = useWheelStore()

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Historique</h1>
          <p className="page-lead">
            Tirages, roues sauvegardées et modifications faites depuis la roue.
          </p>
        </div>
      </div>

      <History
        drawHistory={drawHistory}
        changeLog={changeLog}
        savedConfigurations={savedConfigurations}
      />
    </section>
  )
}

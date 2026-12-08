import History from '../components/History/History.jsx'
import { useWheelStore } from '../context/WheelContext.jsx'

export default function HistoryPage() {
  const { drawHistory, changeLog } = useWheelStore()

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Historique</h1>
          <p className="page-lead">
            Chaque tirage fata conserve le prix obtenu, qu’il ait été validé ou invalidé.
          </p>
        </div>
      </div>

      <History drawHistory={drawHistory} changeLog={changeLog} />
    </section>
  )
}

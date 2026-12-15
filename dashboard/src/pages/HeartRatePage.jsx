import BpmChart from '../components/BpmChart'

export default function HeartRatePage({ bpmHistory }) {
  return <BpmChart data={bpmHistory} />
}

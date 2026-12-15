import CompassCard from '../components/CompassCard'

export default function OrientationPage({ device }) {
  if (!device) return null
  return <CompassCard device={device} />
}

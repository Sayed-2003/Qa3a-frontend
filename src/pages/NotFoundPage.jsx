import { Link } from 'react-router'
import { Empty } from '../components/Workspace'

export default function NotFoundPage() {
  return <main><h1>404</h1><Empty title="This door is closed" icon="door"
    action={<Link className="btn btn-primary" to="/">Return home</Link>}>The page may have moved or the link may be incomplete.</Empty></main>
}

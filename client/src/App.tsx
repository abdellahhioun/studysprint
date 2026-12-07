import { WeatherCard } from './components/WeatherCard'
import TasksPage from './pages/TasksPage'

function App() {
  return (
    <main className="page">
      <header className="page__header">
        <div className="page__title">
          <h1>StudySprint</h1>
          <p className="page__tagline">Plan your study sessions, one task at a time.</p>
        </div>
        <WeatherCard />
      </header>

      <TasksPage />
    </main>
  )
}

export default App

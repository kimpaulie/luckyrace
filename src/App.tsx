import { useReducer, useCallback } from 'react'
import type { AppState, AppAction, Participant, GameOptions } from './types'
import { DEFAULT_OPTIONS } from './types'
import { randomInt } from './utils/random'
import { getRaceDuration } from './utils/raceConfig'
import { generateRaceTimeline } from './engine/raceEngine'
import InputScreen from './screens/InputScreen'
import PrepScreen from './screens/PrepScreen'
import ResultScreen from './screens/ResultScreen'

const initialState: AppState = {
  screen: 'INPUT',
  participants: [],
  options: DEFAULT_OPTIONS,
  winnerId: null,
  timeline: null,
}

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'GO_TO_PREP':
      return {
        ...state,
        screen: 'PREP',
        participants: action.participants,
        options: action.options,
        winnerId: null,
        timeline: null,
      }
    case 'UPDATE_PREP_OPTIONS':
      return { ...state, options: action.options }
    case 'START_RACE':
      return {
        ...state,
        screen: 'PREP',
        winnerId: action.winnerId,
        timeline: action.timeline,
      }
    case 'RACE_FINISHED':
      return { ...state, screen: 'RESULT' }
    case 'RESTART':
      return { ...state, screen: 'PREP', winnerId: null, timeline: null }
    case 'EDIT_PARTICIPANTS':
      return { ...state, screen: 'INPUT', winnerId: null, timeline: null }
    default:
      return state
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)

  const handleEnterStadium = useCallback((participants: Participant[], options: GameOptions) => {
    dispatch({ type: 'GO_TO_PREP', participants, options })
  }, [])

  const handleStartRace = useCallback(() => {
    const selectedWinnerId = state.participants[randomInt(0, state.participants.length)].id
    const timeline = generateRaceTimeline({
      participantIds: state.participants.map((participant) => participant.id),
      winnerId: selectedWinnerId,
      duration: getRaceDuration(state.options.trackLength),
    })
    dispatch({ type: 'START_RACE', winnerId: timeline.winnerId, timeline })
  }, [state.options.trackLength, state.participants])

  const handleRaceFinished = useCallback(() => {
    dispatch({ type: 'RACE_FINISHED' })
  }, [])

  const handleRestart = useCallback(() => {
    dispatch({ type: 'RESTART' })
  }, [])

  const handleEditParticipants = useCallback(() => {
    dispatch({ type: 'EDIT_PARTICIPANTS' })
  }, [])

  const handlePrepOptionsChange = useCallback((options: GameOptions) => {
    dispatch({ type: 'UPDATE_PREP_OPTIONS', options })
  }, [])

  switch (state.screen) {
    case 'INPUT':
      return (
        <InputScreen
          onEnterStadium={handleEnterStadium}
          initialParticipants={state.participants}
          initialOptions={state.options}
        />
      )
    case 'PREP':
      return (
        <PrepScreen
          participants={state.participants}
          options={state.options}
          timeline={state.timeline}
          winnerId={state.winnerId}
          onStartRace={handleStartRace}
          onRaceFinished={handleRaceFinished}
          onBack={handleEditParticipants}
          onOptionsChange={handlePrepOptionsChange}
        />
      )
    case 'RESULT':
      return (
        <ResultScreen
          participants={state.participants}
          winnerId={state.winnerId!}
          options={state.options}
          timeline={state.timeline!}
          onRestart={handleRestart}
          onEditParticipants={handleEditParticipants}
        />
      )
  }
}

import type { ClientModule } from 'claude-code'

// A clickable chip for the floating buttons: a BesidePrompt cell takes no Button.
// With a label it is the main action (accent background, light under the pointer), without one a quiet icon.
const Chip: ClientModule<{ icon: string; label?: string }, { isOver: boolean }> = ({ icon, label }, surface) => {
  const { Text } = surface.elements
  const isOver = surface.state?.isOver ?? false

  surface.onPointer(e => {
    if (e.type === 'enter' || e.type === 'leave') {
      surface.setState({ isOver: e.type === 'enter' })
      surface.post(e.type)
    } else if (e.type === 'down' && e.button === 'left') {
      surface.post('press')
    }
  })

  if (!label) {
    return <Text color={isOver ? 'text' : 'inactive'}> {icon} </Text>
  }

  return (
    <Text bold color="inverseText" backgroundColor={isOver ? 'text' : 'claude'}>
      {` ${icon} ${label} `}
    </Text>
  )
}

export default Chip

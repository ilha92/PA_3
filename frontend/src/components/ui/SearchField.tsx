type SearchFieldProps = {
  label: string
  placeholder: string
  inputClass: string
  hideLabel?: boolean
  autofocus?: boolean
  value?: string
  onInput: (value: string) => void
}

export function SearchField(props: SearchFieldProps) {
  return (
    <label class="block" classList={{ 'text-mist text-sm font-medium': !props.hideLabel }}>
      <span classList={{ 'sr-only': props.hideLabel }}>{props.label}</span>
      <input
        type="search"
        value={props.value}
        placeholder={props.placeholder}
        class={props.inputClass}
        autofocus={props.autofocus}
        onInput={(event) => props.onInput(event.currentTarget.value)}
      />
    </label>
  )
}

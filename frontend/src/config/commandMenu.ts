export type CommandItem = {
  id: string
  labelKey: string
  href?: string
  action?: 'logout'
  audioSrc?: string
  imageSrc?: string
}

export type CommandSection = {
  id: string
  titleKey: string
  items: CommandItem[]
}

export const COMMAND_MENU: CommandSection[] = [
  {
    id: 'themes',
    titleKey: 'commandMenu.themes.title',
    items: [
      {
        id: 'frutigeraero',
        labelKey: 'commandMenu.themes.items.frutigeraero',
        audioSrc: '/themes/frutigeraero.mp3',
        imageSrc: 'https://imgs.search.brave.com/B4MpCIaj1tn98D3p5IQ5_6Noc5IYSCvl7TeylpNjXlk/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pLnBp/bmltZy5jb20vb3Jp/Z2luYWxzLzZiLzlk/L2I5LzZiOWRiOTNh/NmVjNGViMWNlYmNi/Njg1NDY2OWMxZjVi/LmpwZw',
      },
      {
        id: 'greennostalgia',
        labelKey: 'commandMenu.themes.items.greennostalgia',
        audioSrc: '/themes/greennostalgia.mp3',
        imageSrc: 'https://imgs.search.brave.com/32A5A-Ip-132r_o5Z8XnJX5i8bcUOpJsw4dC33uox-w/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pLnJl/ZGQuaXQvM3Vuc2du/eTVvdXA4MS5qcGc'
      },
      {
        id: 'ambiance',
        labelKey: 'commandMenu.themes.items.ambiance',
        audioSrc: '/themes/ambiance.mp3',
        imageSrc: 'https://imgs.search.brave.com/3vz091psPsX65XHvG_i2sOfn6So_Un2rCMAlYgYbNyQ/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pbWFn/ZXMuc3F1YXJlc3Bh/Y2UtY2RuLmNvbS9j/b250ZW50L3YxLzVm/MzFhODFjYmZjYmFk/NTI0NTgyNzk5NS8x/NTk3MDk2OTQ3MzY5/LUdWNjBSSkswNldC/STdFVk5PN1dYLzIw/MTQwMzAxX1RyYWRl/LTE1MV8wMTI0LWNv/cHkuanBn'
      },
      { id: 'none', labelKey: 'commandMenu.themes.items.none' },
    ],
  },
]

export function Badge({trait}:{trait:string}) {
  return <g fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round">
    {trait==='Quiet' ? <path d="M-8 -3H-5L0 -7V7L-5 3H-8Z M4 -2L8 2 M4 2L8 -2"/> :
     trait==='Wise' ? <path d="M-8 -6Q-3 -7 0 -4Q3 -7 8 -6V5Q3 4 0 7Q-3 4 -8 5Z M0 -4V7"/> :
     trait==='Sporty' ? <path d="M-6 -7H6L5 0Q0 7 -5 0Z M-6 -5H-9Q-9 0 -5 0 M6 -5H9Q9 0 5 0 M0 3V7 M-4 7H4"/> :
     trait==='Prankster' ? <path d="M-8 -5Q0 -2 8 -5Q9 5 0 7Q-9 5 -8 -5Z M-5 -1L-3 0M5 -1L3 0M-3 2Q0 5 3 2"/> :
     trait==='Foodie' ? <path d="M-8 -1H8Q6 7 0 7Q-6 7 -8 -1Z M-4 -4L-3 -7 M1 -4L2 -7M5 -4L6 -7"/> :
     <path d="M-7 0L-2 6L8 -6 M-7 -6V-2 M-9 -4H-5"/>}
  </g>;
}

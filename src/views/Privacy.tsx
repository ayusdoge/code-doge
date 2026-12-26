import { accountsOn } from '../account'

export const Privacy = () => (
  <main className="page">
    <h1>Privacy</h1>
    <p className="tip">Code Doge has no ads and no cookies for tracking. {accountsOn ? 'Your work stays in your browser unless you choose to sign in.' : 'Your work stays in your browser.'}</p>
    <section className="prose">
      <h2>What is saved, and where</h2>
      <p>Your finished lessons, XP, coins, quiz answers and code are saved in this browser's storage, on this device. {accountsOn ? 'Unless you sign in, Code Doge does not receive a copy.' : 'Code Doge does not receive a copy.'} Clearing the browser's data for this site deletes them for good, so <a href="#/revise">download a backup</a> first if you want to keep them.</p>
      {accountsOn && <>
        <h2>If you sign in</h2>
        <p>Signing in is optional. Google tells us your name, email address and profile picture address, never your password. We use them only to know which progress is yours. We do not send you emails, and we do not sell or share your details.</p>
        <p>A copy of your progress is then saved in your account: finished lessons, quiz, puzzle and exam results, the days you learned, your profile name, coins and what you bought, your settings, and the code you wrote in lessons, exercises and the playground. Leave passwords and private details out of your code. Other users cannot see this copy. The people who run Code Doge could, but only look if you ask for help with your account.</p>
        <h2>What friends see</h2>
        <p>Only people you accept as friends can open your profile. They see your profile name, what your Doge is wearing, XP, days in a row, streak freezes, how many lessons you finished and the latest one, when you started, and which of the last seven days you learned on. They never see your email address, your code or your quiz answers.</p>
        <p>Your friend code works like a phone number. Someone who has it can see your profile name and ask to be your friend. You can change the code on the <a href="#/friends">Friends page</a>, and the old one stops working. Removing a friend closes your profile to them at once.</p>
        <p>Accounts and progress are stored by <a href="https://firebase.google.com/support/privacy">Firebase</a>, a Google service, which also records sign-in times and IP addresses to keep accounts safe.</p>
        <p>You can delete your account, its saved copy, your profile and your friends list at any time on the <a href="#/account">Account page</a>.</p>
      </>}
      <h2>Running code</h2>
      <p>Python runs inside your browser. {accountsOn ? 'Running code does not send it anywhere.' : 'The code you write is not sent anywhere.'}</p>
      <h2>Share links</h2>
      <p>A share link holds your code, and any input you typed, inside the link itself. Anyone who has the link can read them, so leave out passwords and private details.</p>
      <p>A challenge link holds the name you typed, your score and your time. Your friend's answer comes back the same way, in a link they choose to send.</p>
      <h2>Daily reminder</h2>
      <p>The reminder is an event in your own calendar. We do not know who added one. The time you pick is kept on this device, and it is part of the link that makes the event.</p>
      <h2>The company that hosts this site</h2>
      <p>Like any website, the server that sends you these pages sees your IP address and which files your browser asked for.</p>
      {accountsOn && <>
        <h2>Feedback</h2>
        <p>When you send feedback, we save your message, what it is about, the page you were on and the time, with Firebase. Your name and account are not attached, and other visitors cannot read it. Leave out private details.</p>
      </>}
      <h2>Counting visits</h2>
      <p>To learn how many people use Code Doge and which lessons they open, we count visits with <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</a>. It uses no cookies. For each visit it records the page, the time, the site you came from, your country or region, and the kind of device and browser. It does not record your name, your email address, your code, your friend code or anything inside a share link. We see totals, not people.</p>
      {accountsOn && <p>The "people online now" number comes from Firebase. While Code Doge is open and in view, this page keeps one mark there that holds only the time you arrived. It has no name or account in it, and it is removed within a few minutes of leaving. Firebase sees your IP address while you are connected.</p>}
      <p>If your browser sends a "Do Not Track" or "Global Privacy Control" signal, your visit is not counted by Vercel.</p>
    </section>
  </main>
)

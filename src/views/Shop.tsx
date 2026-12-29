import { useState } from 'react'
import { coins, FREEZE_PRICE, freezes, ITEMS, MAX_FREEZES, owns } from '../coins'
import { Coin, Flake } from '../components/Coins'
import { Doge, DogeHead } from '../components/Doge'
import { MeNav } from '../components/Me'
import { Redeem } from '../components/Redeem'
import { play } from '../sound'
import { buyFreeze, buyItem, putOn, useProgress } from '../store'

export function Shop() {
  const p = useProgress()
  const [picked, setPicked] = useState('')
  const have = coins(p), held = freezes(p)
  const item = ITEMS.find((i) => i.id === picked)
  const short = (price: number) => `You need ${price - have} more ${price - have === 1 ? 'coin' : 'coins'}`
  const worn = !!item && p.wear[item.slot] === item.id
  const Price = ({ n }: { n: number }) => <><Coin />{n}</>
  return (
    <main className="page">
      <MeNav at="shop" />
      <div className="shop-top"><h1>Shop</h1><p className="balance" role="status"><Coin />{have} <small>Doge {have === 1 ? 'coin' : 'coins'}</small></p></div>
      <section className="freeze">
        <Flake />
        <div>
          <h2>Streak freeze</h2>
          <p>Miss a day and your streak stays. It works by itself, one freeze for each missed day. You have {held} of {MAX_FREEZES}.</p>
        </div>
        <button disabled={held >= MAX_FREEZES || have < FREEZE_PRICE} onClick={() => { if (buyFreeze()) play('coins') }}>
          {held >= MAX_FREEZES ? 'You have enough' : have < FREEZE_PRICE ? short(FREEZE_PRICE) : <>Buy for <Price n={FREEZE_PRICE} /></>}
        </button>
      </section>
      <Redeem />
      <section>
        <h2>Dress up Doge</h2>
        <div className="fitting">
          <div className="fitting-doge">
            <Doge tall mood={item ? 'wow' : 'happy'} wear={item ? { ...p.wear, [item.slot]: item.id } : p.wear} />
            <h3 role="status">{item ? item.name : 'Your Doge'}</h3>
            <p>{!item ? 'Pick something to try it on.' : worn ? 'He is wearing it.' : owns(p, item.id) ? 'It is yours.' : 'Just trying it on.'}</p>
            {item && (worn ? <button onClick={() => { putOn(item.slot, ''); setPicked('') }}>Take it off</button>
              : owns(p, item.id) ? <button className="primary" onClick={() => putOn(item.slot, item.id)}>Wear it</button>
              : <button className="primary" disabled={have < item.price} onClick={() => { if (buyItem(item.id)) play('coins') }}>{have < item.price ? short(item.price) : <>Buy for <Price n={item.price} /></>}</button>)}
          </div>
          <ul className="rack">
            {ITEMS.map((i) => (
              <li key={i.id}><button aria-pressed={picked === i.id} onClick={() => setPicked(picked === i.id ? '' : i.id)}>
                {i.slot === 'scarf' ? <Doge tall wear={{ scarf: i.id }} /> : <DogeHead tall wear={{ [i.slot]: i.id }} />}
                {i.name}
                <span className={p.wear[i.slot] === i.id ? 'price worn' : 'price'}>{p.wear[i.slot] === i.id ? 'Wearing' : owns(p, i.id) ? 'Yours' : <Price n={i.price} />}</span>
              </button></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="quiet">
        <p>Every lesson earns a chest with 15 to 60 coins. Finishing a whole stage adds 100, and each daily puzzle adds 10. Doge coins only work in Code Doge. They are not the cryptocurrency Dogecoin, and they cannot be bought or sold for money.</p>
      </section>
    </main>
  )
}

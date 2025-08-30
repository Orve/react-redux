import React, { useState, useMemo } from 'react'
import styled from 'styled-components'
import * as color from './color'
import { Card } from './Card'
import { PlusIcon } from './icon'
import { InputForm as _InputForm } from './InputForm'

export function Column({
  // ★ 可能なら columnId を親から受け取る。無いなら title を代用キーに
  columnId,
  title,
  filterValue: rawFilterValue,
  cards: rawCards,
  onCardDragStart,
  onCardDrop,
  onCardDeleteClick,
  text,
  onTextChange,
  onTextConfirm,
  onTextCancel,
}: {
  columnId?: string
  title?: string
  filterValue?: string
  cards?: { id: string; text?: string }[]
  onCardDragStart?(id: string): void
  onCardDrop?(entered: string | null): void
  onCardDeleteClick?(id: string): void
  text?: string
  onTextChange?(value: string): void
  onTextConfirm?(): void
  onTextCancel?(): void
}) {
  const filterValue = rawFilterValue?.trim()
  const keywords = filterValue?.toLowerCase().split(/\s+/g) ?? []

  const cards = useMemo(
    () =>
      rawCards?.filter(({ text }) =>
        keywords.every((w) => text?.toLowerCase().includes(w)),
      ) ?? [],
    [rawCards, keywords]
  )

  const totalCount = rawCards?.length ?? -1

  const [inputMode, setInputMode] = useState(false)
  const toggleInput = () => setInputMode((v) => !v)
  const confirmInput = () => { onTextConfirm?.() }
  const cancelInput = () => { setInputMode(false); onTextCancel?.() }

  const [draggingCardId, setDraggingCardId] = useState<string | undefined>(undefined)
  const handleCardDragStart = (id: string) => { setDraggingCardId(id); onCardDragStart?.(id) }

  // ---------------------------
  // ✅ デバッグは JSX の外で：重複ID検知（rawCardsベース）
  // ---------------------------
  if (process.env.NODE_ENV !== 'production' && rawCards?.length) {
    console.log('[rawCards]', rawCards) // rawCardsの内容を確認
    const ids = rawCards.map(c => c.id)
    const dups = ids.filter((v, i, a) => a.indexOf(v) !== i)
    if (dups.length) {
      console.warn('[dups@Column]', columnId ?? title ?? '(unknown)', dups)
    }
  }

  const uniqueCards = rawCards
    ? rawCards.filter((card, index, self) =>
        index === self.findIndex(c => c.id === card.id)
      )
    : []

  const colKeyPrefix = columnId ?? title ?? `col-${Math.random()}`

  return (
    <Container>
      <Header>
        {totalCount >= 0 && <CountBadge>{totalCount}</CountBadge>}
        <ColumnName>{title}</ColumnName>
        <AddButton onClick={toggleInput} />
      </Header>

      {inputMode && (
        <InputForm
          value={text}
          onChange={onTextChange}
          onConfirm={confirmInput}
          onCancel={cancelInput}
        />
      )}

      {rawCards == null ? (
        <Loading />
      ) : (
        <>
          {filterValue && <ResultCount>{cards.length} results</ResultCount>}

          <VerticalScroll>
            {uniqueCards?.map(({ id, text }, i) => (
              <Card.DropArea
                key={`${colKeyPrefix}:${id}`}
                disabled={
                  draggingCardId !== undefined &&
                  (id === draggingCardId || cards[i - 1]?.id === draggingCardId)
                }
                onDrop={() => onCardDrop?.(id)}
              >
                <Card
                  text={text}
                  onDragStart={() => handleCardDragStart(id)}
                  onDragEnd={() => setDraggingCardId(undefined)}
                  onDeleteClick={() => onCardDeleteClick?.(id)}
                />
              </Card.DropArea>
            ))}

            <Card.DropArea
              style={{ height: '100%' }}
              disabled={
                draggingCardId !== undefined &&
                cards[cards.length - 1]?.id === draggingCardId
              }
              onDrop={() => onCardDrop?.(null)}
            />
          </VerticalScroll>
        </>
      )}
    </Container>
  )
}


const Container = styled.div`
  display: flex;
  flex-flow: column;
  width: 355px;
  height: 100%;
  border: solid 1px ${color.Silver};
  border-radius: 6px;
  background-color: ${color.LightSilver};

  > :not(:last-child) {
    flex-shrink: 0;
  }
`

const Header = styled.div`
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 8px;
`

const CountBadge = styled.div`
  margin-right: 8px;
  border-radius: 20px;
  padding: 2px 6px;
  color: ${color.Black};
  background-color: ${color.Silver};
  font-size: 12px;
  line-height: 1;
`

const ColumnName = styled.div`
  color: ${color.Black};
  font-size: 14px;
  font-weight: bold;
`

const AddButton = styled.button.attrs({
  type: 'button',
  children: <PlusIcon />,
})`
  margin-left: auto;
  color: ${color.Black};

  :hover {
    color: ${color.Blue};
  }
`

const InputForm = styled(_InputForm)`
  padding: 8px;
`

const Loading = styled.div.attrs({
  children: 'Loading...',
})`
  padding: 8px;
  font-size: 14px;
`

const ResultCount = styled.div`
  color: ${color.Black};
  font-size: 12px;
  text-align: center;
`

const VerticalScroll = styled.div`
  height: 100%;
  padding: 8px;
  overflow-y: auto;
  flex: 1 1 auto;

  > :not(:first-child) {
    margin-top: 8px;
  }
`

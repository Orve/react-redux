import React, { useState, useEffect } from "react";
import styled from "styled-components";
import { useDispatch, useSelector } from 'react-redux'
import { produce } from "immer";
import { randomID, sortBy, reorderPatch } from './util'
import { api, ColumnID, CardID } from "./api";
import { Header as _Header } from "./Header";
import { Column } from "./Column";
import { DeleteDialog } from "./DeleteDialog";
import { Overlay as _Overlay } from "./Overlay";
 import { State as RootState, Action } from './reducer'
 
type State = {
   columns?: {
     id: ColumnID
     title?: string
     text?: string
     cards?: {
       id: CardID
       text?: string
     }[]
   }[]
   cardsOrder: Record<string, CardID | ColumnID>
}


export function App() {
  const dispatch = useDispatch()
  const filterValue = useSelector((state: RootState) => state.filterValue);
  const setFilterValue = (value: string) =>
     dispatch({
       type: 'Filter.SetFilter',
       payload: {
         value,
       },
     })
  const [{ columns, cardsOrder }, setData] = useState<State>({ cardsOrder: {} })

    useEffect(() => {
    ;(async () => {
      try {
        const [columns, unorderedCards, cardsOrder] = await Promise.all([
          api('GET /v1/columns', null),
          api('GET /v1/cards', null),
          api('GET /v1/cardsOrder', null),
        ])

        setData(
          produce((draft: State) => {
            draft.columns = columns
            draft.cardsOrder = cardsOrder
            
                         // 各カラムにカードを割り当て
             draft.columns?.forEach(column => {
               // カラムIDが最初のカードとして設定されているカードを取得
               const firstCardId = column.id;
               
               if (cardsOrder[firstCardId]) {
                 // そのカラムにカードがある場合、sortByでソート
                 column.cards = sortBy(unorderedCards, cardsOrder, firstCardId);
               } else {
                 // そのカラムにカードがない場合、空配列
                 column.cards = [];
               }
             })
          })
        )
      } catch (error) {
        console.error('初期データの取得に失敗しました:', error)
      }
    })()
  }, [])

  const [draggingCardID, setDraggingCardID] = useState<string | undefined>(
    undefined
  );

  const dropCardTo = (toID: string) => {
    const fromID = draggingCardID;
    if (!fromID) return;

    setDraggingCardID(undefined);

    if (fromID === toID) return;

    const patch = reorderPatch(cardsOrder, fromID, toID);

    setData(
      produce((draft: State) => {
        // cardsOrderを更新
        draft.cardsOrder = {
          ...draft.cardsOrder,
          ...patch,
        };

        // 元のカラムからカードを削除
        const fromColumn = draft.columns?.find(column =>
          column.cards?.some(card => card.id === fromID)
        );
        let movedCard;
        if (fromColumn) {
          movedCard = fromColumn.cards?.find(card => card.id === fromID);
          fromColumn.cards = fromColumn.cards?.filter(card => card.id !== fromID);
        }

        // 新しいカラムにカードを追加
        const toColumn = draft.columns?.find(column => column.id === toID);
        if (toColumn && movedCard) {
          toColumn.cards = toColumn.cards ? [movedCard, ...toColumn.cards] : [movedCard];
        }

        // 各カラムのカードを再ソート
        const unorderedCards = draft.columns?.flatMap(c => c.cards ?? []) ?? [];
        draft.columns?.forEach(column => {
          const firstCardId = column.id;
          if (draft.cardsOrder[firstCardId]) {
            column.cards = sortBy(unorderedCards, draft.cardsOrder, firstCardId);
          }
        });
      })
    );

    // APIに保存
    try {
      console.log('[API PATCH] cardsOrder:', patch);
      api('PATCH /v1/cardsOrder', patch);
    } catch (error) {
      console.error("並び順の保存に失敗しました:", error);
    }
  };

  const setText = (columnID: string, value: string) => {
    setData(
      produce((draft: State) => {
        const column = draft.columns?.find((c) => c.id === columnID);
        if (!column) return;

        column.text = value;
      })
    );
  };

         const addCard = async (columnID: string) => {
       const column = columns?.find((c) => c.id === columnID);
       if (!column) return;
     
       const text = column.text;
       if (!text?.trim()) return; // 空のテキストは追加しない
     
       const cardID = randomID();
     
       try {
         // APIサーバーにカードを保存
         await api('POST /v1/cards', {
           id: cardID,
           text: text,
         });
     
         // 成功したらフロントエンドの状態を更新
         setData(
           produce((draft: State) => {
             const column = draft.columns?.find((c) => c.id === columnID);
             if (!column) return
     
             // カードを追加
             if (!column.cards) column.cards = [];
             column.cards.unshift({
               id: cardID,
               text: text,
             });
             column.text = "";
             
             // 並び順を更新（シンプルな方法）
             if (column.cards.length === 1) {
               // 最初のカードの場合
               draft.cardsOrder[columnID] = cardID;
               draft.cardsOrder[cardID] = cardID; // 自分自身を指す
             } else {
               // 既存のカードがある場合
               const secondCard = column.cards[1];
               draft.cardsOrder[cardID] = secondCard.id;
               draft.cardsOrder[columnID] = cardID; // カラムの最初のカードとして設定
             }
           })
         );
         
         // 更新されたcardsOrderをAPIに保存
         try {
           // 最新の状態を取得して保存
           const currentState = await api('GET /v1/cardsOrder', null);
           const updatedCardsOrder = { ...currentState };
           
           // カラムの最初のカードを設定
           if (column.cards && column.cards.length > 0) {
             const firstCard = column.cards[0];
             updatedCardsOrder[columnID] = firstCard.id;
             
             // カード間の順序関係を設定
             if (column.cards.length > 1) {
               const secondCard = column.cards[1];
               updatedCardsOrder[firstCard.id] = secondCard.id;
             } else {
               updatedCardsOrder[firstCard.id] = firstCard.id; // 自分自身を指す
             }
           }
           
           await api('PATCH /v1/cardsOrder', updatedCardsOrder);
         } catch (error) {
           console.error("並び順の保存に失敗しました:", error);
         }
       } catch (error) {
         console.error("APIエラー:", error);
       }
     };

  const [deletingCardID, setDeletingCardID] = useState<string | undefined>(
    undefined
  );
  const deleteCard = async () => {
    const cardID = deletingCardID;
    if (!cardID) return;

    setDeletingCardID(undefined)
    
    try {
      // APIからカードを削除
      await api('DELETE /v1/cards', { id: cardID });

      // フロントエンドの状態を更新
      setData(
        produce((draft: State) => {
          const column = draft.columns?.find(col =>
            col.cards?.some(c => c.id === cardID),
          )
          if (!column) return

          // カードを削除
          column.cards = column.cards?.filter(c => c.id !== cardID)
          
          // cardsOrderからも削除
          delete draft.cardsOrder[cardID]
        }),
      )
    } catch (error) {
      console.error("カードの削除に失敗しました:", error);
    }
  }

  return (
    <Container>
      <Header filterValue={filterValue} onFilterChange={setFilterValue} />

      <MainArea>
        <HorizontalScroll>
          {!columns ? (
            <Loading />
          ) : (
            columns.map(({ id: columnID, title, cards, text }) => (
              <Column
                key={columnID}
                title={title}
                filterValue={filterValue}
                cards={cards}
                onCardDragStart={(cardID) => setDraggingCardID(cardID)}
                onCardDrop={(entered) => dropCardTo(entered ?? columnID)}
                onCardDeleteClick={(cardID) => setDeletingCardID(cardID)}
                text={text}
                onTextChange={(value) => setText(columnID, value)}
                onTextConfirm={() => addCard(columnID)}
              />
            ))
          )}
        </HorizontalScroll>
      </MainArea>
      {deletingCardID && (
        <Overlay onClick={() => setDeletingCardID(undefined)}>
          <DeleteDialog
            onConfirm={deleteCard}
            onCancel={() => setDeletingCardID(undefined)}
          />
        </Overlay>
      )}
    </Container>
  );
}

const Container = styled.div`
  display: flex;
  flex-flow: column;
  height: 100%;
`;

const Header = styled(_Header)`
  flex-shrink: 0;
`;

const MainArea = styled.div`
  height: 100%;
  padding: 16px 0;
  overflow-y: auto;
`;

const HorizontalScroll = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;

  > * {
    margin-left: 16px;
    flex-shrink: 0;
  }

  ::after {
    display: block;
    flex: 0 0 16px;
    content: "";
  }
`;

const Loading = styled.div.attrs({
  children: "Loading...",
})`
  font-size: 14px;
`;

const Overlay = styled(_Overlay)`
  display: flex;
  justify-content: center;
  align-items: center;
`;

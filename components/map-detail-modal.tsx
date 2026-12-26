"use client";

import { useState } from "react";

import { CollectionModal } from "@/components/collection-modal";
import { DetailModal } from "@/components/detail-modal";
import { LoadError } from "@/components/load-error";
import { MapDetailView } from "@/components/map-detail-view";
import { ModalLoading } from "@/components/modal-loading";
import { SongModal } from "@/components/song-modal";
import { useCatalog } from "@/lib/client/catalog-cache";
import { regionHref } from "@/lib/catalog/regions";
import type { MapDetailResult } from "@/lib/catalog/items";
import type { RegionId } from "@/lib/catalog/types";

interface MapDetailModalProps {
  mapId: number;
  region: RegionId;
  onClose: () => void;
}

export function MapDetailModal({ mapId, region, onClose }: MapDetailModalProps) {
  const { data, error, retry } = useCatalog<MapDetailResult>(
    `/api/v1/items/maps/${mapId}?region=${region}`,
  );
  const [musicId, setMusicId] = useState<number | null>(null);
  const [collectionRef, setCollectionRef] = useState<{ kind: string; id: number } | null>(null);

  return (
    <>
      <DetailModal
        key={`${region}-${mapId}`}
        className="max-w-4xl"
        label="地图详情"
        href={regionHref(`/items/maps/${mapId}`, region)}
        onClose={onClose}
      >
        {data ? (
          <MapDetailView
            map={data.map}
            musicTitles={data.musicTitles}
            region={region}
            onOpenMusic={setMusicId}
            onOpenCollection={(kind, id) => setCollectionRef({ kind, id })}
          />
        ) : error ? (
          <LoadError message={error} onRetry={retry} />
        ) : (
          <ModalLoading label="正在加载地图…" />
        )}
      </DetailModal>
      {musicId !== null ? (
        <SongModal region={region} songId={musicId} onClose={() => setMusicId(null)} />
      ) : null}
      {collectionRef ? (
        <CollectionModal
          region={region}
          kind={collectionRef.kind}
          id={collectionRef.id}
          onClose={() => setCollectionRef(null)}
        />
      ) : null}
    </>
  );
}

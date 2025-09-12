'use client';

import { useState, useMemo } from 'react';
import styles from './ClusterPreviewPopup.module.css';

// Helper function to get the correct image URL using sample_id format
function getImageUrl(item) {
  // Check for face_detections with sample_id first
  if (item.face_detections && Array.isArray(item.face_detections) && item.face_detections.length > 0) {
    const fd = item.face_detections[0];
    if (fd.sample_id) {
      return `http://192.168.18.70:5000/6/samples/faces/${fd.sample_id}`;
    }
  }
  
  // Fallback to other image sources
  return item.image_origin || item.imageCandidates?.[0] || item.image || item.source;
}

function ImageWithFallback({ src, alt, fallbackIcon }) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <img
        src={fallbackIcon}
        alt="No image available"
        className={styles.previewImage}
        onError={() => setHasError(true)}
      />
    );
  }

  // Use image-proxy for external URLs
  const proxiedSrc = src.startsWith('http') ? `/api/image-proxy?url=${encodeURIComponent(src)}` : src;

  return (
    <img
      src={proxiedSrc}
      alt={alt}
      className={styles.previewImage}
      onError={() => setHasError(true)}
    />
  );
}

export default function ClusterPreviewPopup({ 
  isOpen, 
  onClose, 
  clusterData = [], 
  onSeeDetails, 
  activeTab = 'events',
  fallbackIcon = '/camera-icon.svg',
  realTimeStreamEvents = [] // New prop for real-time stream events
}) {
  // Get recent items (last 3-5 items) for preview
  const recentItems = useMemo(() => {
    if (activeTab === 'events') {
      return (clusterData || []).slice(0, 10);
    } else if (activeTab === 'streams') {
      // Use realTimeStreamEvents if available, otherwise fall back to clusterData
      let streamData = realTimeStreamEvents || clusterData || [];
      
      // If we have cluster location data, filter by proximity
      if (clusterData && clusterData.length > 0 && clusterData[0].location) {
        const clusterLat = clusterData[0].location.geo_position?.latitude;
        const clusterLng = clusterData[0].location.geo_position?.longitude;
        
        if (clusterLat && clusterLng) {
          streamData = streamData.filter(item => {
            const itemLat = item.location?.geo_position?.latitude;
            const itemLng = item.location?.geo_position?.longitude;
            
            if (!itemLat || !itemLng) return false;
            
            // Calculate distance (simple approximation)
            const distance = Math.sqrt(
              Math.pow(clusterLat - itemLat, 2) + Math.pow(clusterLng - itemLng, 2)
            );
            
            return distance < 0.001; // Adjust threshold as needed
          });
        }
      }
      
      return streamData
        .sort((a, b) => new Date(b.create_time || b.timestamp) - new Date(a.create_time || a.timestamp))
        .slice(0, 10);
    } else if (activeTab === 'dahua') {
      // For Dahua tab, combine normalized Dahua camera data with matching Events API data
      let dauhuaData = clusterData || [];
      
      // Filter for items that are Dahua type or have Dahua-specific fields
      dauhuaData = dauhuaData.filter(item => 
        item.type === 'dahua' || item.trackId || item.cameraId || item.label
      );
      
      // Also include matching events from realTimeStreamEvents based on track_id
      let matchingEvents = [];
      if (realTimeStreamEvents && realTimeStreamEvents.length > 0) {
        // Get track_ids from the Dahua cameras in the cluster
        const dahuaTrackIds = dauhuaData.map(item => item.trackId).filter(Boolean);
        
        // Find events that match these track_ids
        matchingEvents = realTimeStreamEvents.filter(event => 
          event.track_id && dahuaTrackIds.includes(event.track_id)
        );
      }
      
      // Combine camera data and matching events, prioritizing events for display
      const combinedData = [...matchingEvents, ...dauhuaData];
      
      const result = combinedData
        .sort((a, b) => {
          const timeA = new Date(a.create_time || a.when || a.timestamp || 0);
          const timeB = new Date(b.create_time || b.when || b.timestamp || 0);
          return timeB - timeA;
        })
        .slice(0, 3); // Show up to 3 most recent items (events + camera info)
      return result;
    }
    
    return [];
  }, [clusterData, activeTab, realTimeStreamEvents]);

  const totalCount = clusterData.length;
  const locationInfo = clusterData[0] || {};

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.popup} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            {activeTab === 'events' && 'Recent Detections'}
            {activeTab === 'streams' && 'Stream Activity'}
            {activeTab === 'dahua' && 'Dahua Camera Activity'}
          </h3>
          <button className={styles.closeButton} onClick={onClose}>
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
        
        <div className={styles.content}>
          <div className={styles.locationInfo}>
            <div className={styles.locationText}>
              <i className="bi bi-geo-alt"></i>
              <span>{locationInfo.city || 'Unknown'}, {locationInfo.area || 'Unknown Area'}</span>
            </div>
            <div className={styles.countBadge}>
              {totalCount} {activeTab === 'events' ? 'detections' : activeTab === 'streams' ? 'streams' : 'cameras'}
            </div>
          </div>

          {activeTab === 'events' ? (
            recentItems.length > 0 ? (
              <div className={styles.recentItems}>
                <h4 className={styles.sectionTitle}>Recent Activity</h4>
                <div className={styles.itemsList}>
                  {recentItems.map((item, index) => (
                    <div key={item.eventId || index} className={styles.previewItem}>
                      <div className={styles.imageContainer}>
                        <ImageWithFallback
                          src={item.imageCandidates?.[0] || item.image}
                          alt={`${activeTab} preview`}
                          fallbackIcon={fallbackIcon}
                        />
                      </div>
                      <div className={styles.itemInfo}>
                        <div className={styles.itemLabel}>
                          {item.label || 'Unknown'}
                        </div>
                        {item.similarity && (
                          <div className={styles.similarity}>
                            {item.similarity}
                          </div>
                        )}
                        <div className={styles.timestamp}>
                          {item.when && item.when !== '—' ? 
                            new Date(item.when).toLocaleString() : 
                            'Unknown time'
                          }
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.noData}>
                <i className="bi bi-info-circle"></i>
                <span>No recent activity available</span>
              </div>
            )
          ) : activeTab === 'streams' ? (
            recentItems.length > 0 ? (
              <div className={styles.recentItems}>
                <h4 className={styles.sectionTitle}>Recent Activity</h4>
                <div className={styles.itemsList}>
                  {recentItems.map((item, index) => (
                    <div key={item.event_id || index} className={styles.previewItem}>
                      <div className={styles.imageContainer}>
                        <ImageWithFallback
                          src={getImageUrl(item)}
                          alt={`${activeTab} preview`}
                          fallbackIcon={fallbackIcon}
                        />
                      </div>
                      <div className={styles.itemInfo}>
                        <div className={styles.itemLabel}>
                          {item.top_match?.label || item.label || 'Unknown'}
                        </div>
                        {item.top_match?.similarity && (
                          <div className={styles.similarity}>
                            {(item.top_match.similarity * 100).toFixed(1)}%
                          </div>
                        )}
                        <div className={styles.timestamp}>
                          {item.create_time || item.when || item.detection_time ? 
                            new Date(item.create_time || item.when || item.detection_time).toLocaleString() : 
                            'Unknown time'
                          }
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.noData}>
                <i className="bi bi-info-circle"></i>
                <span>No recent activity available</span>
              </div>
            )
          ) : activeTab === 'dahua' ? (
            recentItems.length > 0 ? (
              <div className={styles.recentItems}>
                <h4 className={styles.sectionTitle}>Camera Activity & Detections</h4>
                <div className={styles.itemsList}>
                  {recentItems.map((item, index) => {
                    // Check if this is an Events API item (has event_id, create_time, track_id)
                    const isEventData = item.event_id || item.create_time || (item.track_id && !item.trackId);
                    
                    return (
                      <div key={item.event_id || item.cameraId || item.trackId || index} className={styles.previewItem}>
                        <div className={styles.imageContainer}>
                          <ImageWithFallback
                            src={isEventData ? getImageUrl(item) : (item.image || item.imageCandidates?.[0]) || fallbackIcon}
                            alt={isEventData ? "Detection preview" : "Camera preview"}
                            fallbackIcon={fallbackIcon}
                          />
                        </div>
                        <div className={styles.itemInfo}>
                          {isEventData ? (
                            // Render Events API data
                            <>
                              <div className={styles.itemLabel}>
                                <strong>Detection:</strong> {item.top_match?.label || item.user_data || 'Unknown Person'}
                              </div>
                              <div className={styles.itemLabel}>
                                <strong>Camera ID:</strong> {item.track_id || 'Unknown'}
                              </div>
                              {item.top_match?.similarity && (
                                <div className={styles.itemLabel}>
                                  <strong>Similarity:</strong> {(item.top_match.similarity * 100).toFixed(1)}%
                                </div>
                              )}
                              <div className={styles.itemLabel}>
                                <strong>Location:</strong> {item.location?.city || 'Unknown'}, {item.location?.area || 'Unknown Area'}
                              </div>
                              <div className={styles.timestamp}>
                                <strong>Detection Time:</strong> {item.create_time ? 
                                  new Date(item.create_time).toLocaleString() : 
                                  'Unknown time'
                                }
                              </div>
                            </>
                          ) : (
                            // Render normalized Dahua camera data
                            <>
                              <div className={styles.itemLabel}>
                                <strong>Camera:</strong> {item.label || 'Unknown Camera'}
                              </div>
                              <div className={styles.itemLabel}>
                                <strong>Track ID:</strong> {item.trackId || 'Unknown'}
                              </div>
                              <div className={styles.itemLabel}>
                                <strong>City:</strong> {item.city || locationInfo.city || 'Unknown'}
                              </div>
                              <div className={styles.itemLabel}>
                                <strong>Area:</strong> {item.area || 'Unknown Area'}
                              </div>
                              <div className={styles.timestamp}>
                                <strong>Camera Info:</strong> {item.when && item.when !== '—' ? 
                                  new Date(item.when).toLocaleString() : 
                                  'Static camera data'
                                }
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className={styles.noData}>
                <i className="bi bi-info-circle"></i>
                <span>No camera activity or detections available</span>
              </div>
            )
          ) : (
            <div className={styles.noData}>
              <i className="bi bi-info-circle"></i>
              <span>No data available</span>
            </div>
          )}

          <div className={styles.actions}>
            <button 
              className={styles.seeDetailsButton}
              onClick={() => {
                onSeeDetails(clusterData);
                onClose();
              }}
              disabled={totalCount === 0}
            >
              <i className="bi bi-table"></i>
              See All Details ({totalCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
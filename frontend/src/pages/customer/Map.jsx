import React, { useState, useEffect, useRef, useMemo } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { useAllSportCenters } from "@/hooks/useSportCenter";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { useCourtTypes } from "@/hooks/useCourtType";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProvinces, useWards } from "@/hooks/useAddress";
import { AddressCombobox } from "@/components/AddressCombobox";

mapboxgl.accessToken =
  "pk.eyJ1IjoibWluaHRhbjI5NSIsImEiOiJjbWFyMWl5dWUwNjA5MmtvZm1ya2k1d3EzIn0.JuwWHpleaVe2OL70qNW_ng";

export default function Map() {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markersRef = useRef([]);
  const initTimeoutRef = useRef(null);
  const userMarkerRef = useRef(null);

  const [lng, setLng] = useState(105.85);
  const [lat, setLat] = useState(21.03);
  const [zoom, setZoom] = useState(11);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [showLocationRequest, setShowLocationRequest] = useState(true);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(null);
  const [containerReady, setContainerReady] = useState(false);
  const [courtTypes, setCourtTypes] = useState([]);
  const [selectedCourtType, setSelectedCourtType] = useState("all");

  const [filters, setFilters] = useState({
    province: "",
    ward: "",
  });

  const { data: sportCentersData, isLoading, isError } = useAllSportCenters();
  const { data: courtTypesData, isLoading: isLoadingCourtTypes } =
    useCourtTypes();
  const { data: provinces = [], isLoading: loadingProvinces } = useProvinces();
  const { data: wards = [], isLoading: loadingWards } = useWards(
    filters.province
  );

  useEffect(() => {
    const checkContainer = () => {
      if (mapContainer.current) {
        console.log("Container is ready!");
        setContainerReady(true);
      } else {
        console.log("Container not ready, retrying...");
        setTimeout(checkContainer, 50);
      }
    };

    checkContainer();
  }, []);

  useEffect(() => {
    if (!containerReady || map.current) {
      console.log("Skipping map init:", {
        containerReady,
        mapExists: !!map.current,
      });
      return;
    }

    console.log("Starting map initialization...");

    const initMap = () => {
      try {
        if (!mapContainer.current) {
          console.error("Container disappeared during init");
          setMapError("Map container not found");
          return;
        }

        console.log("Creating map instance...");

        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: "mapbox://styles/mapbox/streets-v11",
          center: [lng, lat],
          zoom: zoom,
          pitch: 0,
          bearing: 0,
          dragRotate: false,
          maxPitch: 0,
          minPitch: 0,
          attributionControl: false,
          failIfMajorPerformanceCaveat: false,
        });

        console.log("Map created successfully");

        const loadTimeout = setTimeout(() => {
          if (!mapLoaded) {
            console.error("Map load timeout");
            setMapError("Map load timeout");
          }
        }, 15000);

        map.current.on("load", () => {
          console.log("Map loaded successfully!");
          clearTimeout(loadTimeout);
          setMapLoaded(true);
          setMapError(null);

          map.current.setPitch(0);
          map.current.setBearing(0);
        });

        map.current.on("error", (e) => {
          console.error("Map error:", e);
          clearTimeout(loadTimeout);
          setMapError(e.error?.message || "Map failed to load");
        });

        map.current.addControl(
          new mapboxgl.NavigationControl({ showCompass: false }),
          "top-right"
        );

        map.current.dragRotate.disable();
        map.current.touchZoomRotate.disableRotation();

        let moveTimeout;
        map.current.on("move", () => {
          clearTimeout(moveTimeout);
          moveTimeout = setTimeout(() => {
            if (map.current) {
              const center = map.current.getCenter();
              const currentZoom = map.current.getZoom();

              setLng(parseFloat(center.lng.toFixed(4)));
              setLat(parseFloat(center.lat.toFixed(4)));
              setZoom(parseFloat(currentZoom.toFixed(2)));
            }
          }, 100);
        });
      } catch (error) {
        console.error("Error creating map:", error);
        setMapError(error.message);
      }
    };

    initTimeoutRef.current = setTimeout(initMap, 200);

    return () => {
      if (initTimeoutRef.current) {
        clearTimeout(initTimeoutRef.current);
      }
      if (map.current) {
        console.log("Cleaning up map...");
        map.current.remove();
        map.current = null;
        setMapLoaded(false);
      }
    };
  }, [containerReady]);

  useEffect(() => {
    if (!mapLoaded || !map.current || !sportCentersData?.success) {
      return;
    }
    addMarkersToMap();
  }, [
    mapLoaded,
    sportCentersData,
    selectedCourtType,
    filters.province,
    filters.ward,
  ]); // Thêm filters.province và filters.ward vào dependencies

  useEffect(() => {
    if (!mapLoaded || !map.current || !userLocation) {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      return;
    }
    addUserLocationMarker([userLocation.lng, userLocation.lat]);
  }, [mapLoaded, userLocation]);

  useEffect(() => {
    if (courtTypesData?.success && Array.isArray(courtTypesData.data)) {
      setCourtTypes(courtTypesData.data);
    }
  }, [courtTypesData]);

  const filteredSportCenters = useMemo(() => {
    if (!sportCentersData?.success || !Array.isArray(sportCentersData.data)) {
      return [];
    }

    return sportCentersData.data.filter((center) => {
      const matchesCourtType =
        selectedCourtType === "all" ||
        (center.courts &&
          center.courts.length > 0 &&
          center.courts.some(
            (court) =>
              court.courtTypeId && court.courtTypeId._id === selectedCourtType
          ));

      const selectedProvinceName = filters.province
        ? provinces.find((p) => p.code === filters.province)?.name
        : null;

      const matchesProvince =
        !filters.province ||
        (center.address?.province &&
          center.address.province === selectedProvinceName);

      const selectedWardName = filters.ward
        ? wards.find((w) => w.code === filters.ward)?.name
        : null;

      const matchesWard =
        !filters.ward ||
        (center.address?.ward && center.address.ward === selectedWardName);

      if (filters.province && !matchesProvince) {
        console.log(
          `Center ${center.name} không khớp tỉnh: ${center.address?.province} vs ${selectedProvinceName}`
        );
      }

      if (filters.ward && !matchesWard) {
        console.log(
          `Center ${center.name} không khớp xã: ${center.address?.ward} vs ${selectedWardName}`
        );
      }

      return matchesCourtType && matchesProvince && matchesWard;
    });
  }, [
    sportCentersData,
    selectedCourtType,
    filters.province,
    filters.ward,
    provinces,
    wards,
  ]);

  useEffect(() => {
    if (filters.province) {
      setFilters((prev) => ({ ...prev, ward: "" }));
    }
  }, [filters.province]);

  const handleProvinceChange = (code) => {
    setFilters((prev) => ({ ...prev, province: code }));
  };

  const handleWardChange = (code) => {
    setFilters((prev) => ({ ...prev, ward: code }));
  };

  const resetFilters = () => {
    setFilters({
      province: "",
      ward: "",
    });
    setSelectedCourtType("all");
  };

  const MARKER_LAYER_ID = "markers-layer";

  const addMarkersToMap = () => {
    console.log("Adding markers...", filteredSportCenters.length);

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    if (map.current.getLayer(MARKER_LAYER_ID)) {
      map.current.removeLayer(MARKER_LAYER_ID);
    }

    if (map.current.getSource(MARKER_LAYER_ID)) {
      map.current.removeSource(MARKER_LAYER_ID);
    }

    filteredSportCenters.forEach((center) => {
      if (!center.latitude || !center.longitude) return;

      const lat = Number(center.latitude);
      const lng = Number(center.longitude);

      const el = document.createElement("div");
      el.className = "custom-marker";
      el.style.position = "absolute";
      el.style.width = "48px";
      el.style.height = "60px";
      el.style.background = "transparent";
      el.style.display = "flex";
      el.style.alignItems = "center";
      el.style.justifyContent = "center";
      el.style.cursor = "pointer";
      el.style.transform = "translate(-24px, -60px)";

      const circle = document.createElement("div");
      circle.style.width = "40px";
      circle.style.height = "40px";
      circle.style.background = "white";
      circle.style.borderRadius = "50%";
      circle.style.position = "absolute";
      circle.style.left = "50%";
      circle.style.top = "0";
      circle.style.transform = "translate(-50%, 0)";
      circle.style.display = "flex";
      circle.style.alignItems = "center";
      circle.style.justifyContent = "center";
      circle.style.zIndex = "1";
      circle.style.boxShadow = "0 3px 8px rgba(0, 0, 0, 0.25)";

      if (center.avatarImage) {
        const avatar = document.createElement("img");
        avatar.src = center.avatarImage;
        avatar.alt = center.name;
        avatar.style.width = "28px";
        avatar.style.height = "28px";
        avatar.style.borderRadius = "50%";
        avatar.style.objectFit = "cover";
        avatar.style.background = "white";
        avatar.onerror = function () {
          this.outerHTML = `<div style="width:28px;height:28px;border-radius:50%;background:white;color:white;display:flex;align-items:center;justify-content:center;font-weight:bold;">${
            center.name?.charAt(0) || "S"
          }</div>`;
        };
        circle.appendChild(avatar);
      } else {
        const initialDiv = document.createElement("div");
        initialDiv.style.width = "28px";
        initialDiv.style.height = "28px";
        initialDiv.style.borderRadius = "50%";
        initialDiv.style.background = "white";
        initialDiv.style.color = "white";
        initialDiv.style.display = "flex";
        initialDiv.style.alignItems = "center";
        initialDiv.style.justifyContent = "center";
        initialDiv.style.fontWeight = "bold";
        initialDiv.textContent = center.name?.charAt(0) || "S";
        circle.appendChild(initialDiv);
      }

      const tail = document.createElement("div");
      tail.style.position = "absolute";
      tail.style.left = "50%";
      tail.style.top = "25px";
      tail.style.transform = "translateX(-50%) rotate(45deg)";
      tail.style.width = "20px";
      tail.style.height = "20px";
      tail.style.borderRadius = "4px";
      tail.style.background = "white";
      tail.style.zIndex = "0";
      tail.style.boxShadow = "4px 4px 8px rgba(0, 0, 0, 0.15)";

      el.appendChild(tail);
      el.appendChild(circle);

      const marker = new mapboxgl.Marker({
        element: el,
        anchor: "bottom",
        offset: [0, 0],
      })
        .setLngLat([lng, lat])
        .addTo(map.current);

      el.addEventListener("click", () => {
        setSelectedCenter(center);
      });

      marker._originalCoords = { lng, lat };
      markersRef.current.push(marker);
    });

    console.log(`Added ${markersRef.current.length} custom HTML markers`);
  };

  const addUserLocationMarker = (coordinates) => {
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    const el = document.createElement("div");
    el.style.width = "16px";
    el.style.height = "16px";
    el.style.backgroundColor = "#4285F4";
    el.style.border = "2px solid white";
    el.style.borderRadius = "50%";
    el.style.boxShadow = "0 0 0 4px rgba(66, 133, 244, 0.3)";

    const userMarker = new mapboxgl.Marker(el)
      .setLngLat(coordinates)
      .addTo(map.current);

    userMarkerRef.current = userMarker;
  };

  const handleGetLocation = () => {
    setShowLocationRequest(false);

    if (!navigator.geolocation) {
      toast.error("Trình duyệt không hỗ trợ định vị");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { longitude, latitude } = position.coords;
        setUserLocation({ lng: longitude, lat: latitude });

        if (map.current) {
          map.current.flyTo({
            center: [longitude, latitude],
            zoom: 14,
            essential: true,
          });
        }

        toast.success("Đã lấy vị trí thành công!");
      },
      (error) => {
        console.error("Location error:", error);
        toast.error("Không thể lấy vị trí");
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  };

  const handleDenyLocation = () => {
    setShowLocationRequest(false);
    toast.info("Bạn có thể xem bản đồ các trung tâm thể thao");
  };

  const handleCourtTypeChange = (courtTypeId) => {
    setSelectedCourtType(courtTypeId);
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const parseCourtImages = (center) => {
    try {
      if (!center.courtImage) return [];

      if (typeof center.courtImage === "string") {
        const parsed = JSON.parse(center.courtImage);
        return Array.isArray(parsed)
          ? parsed
          : parsed.json && Array.isArray(parsed.json)
          ? parsed.json
          : [];
      }

      return Array.isArray(center.courtImage) ? center.courtImage : [];
    } catch (error) {
      return [];
    }
  };

  const [imageModal, setImageModal] = useState({
    isOpen: false,
    images: [],
    currentIndex: 0,
  });

  const openImageModal = (images, index) => {
    setImageModal({
      isOpen: true,
      images,
      currentIndex: index,
    });
  };

  const navigateImages = (direction) => {
    const { images, currentIndex } = imageModal;
    let newIndex;

    if (direction === "next") {
      newIndex = (currentIndex + 1) % images.length;
    } else {
      newIndex = (currentIndex - 1 + images.length) % images.length;
    }

    setImageModal((prev) => ({
      ...prev,
      currentIndex: newIndex,
    }));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Đang tải dữ liệu...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-red-500">Lỗi khi tải dữ liệu</p>
      </div>
    );
  }

  if (mapError) {
    return (
      <div className="flex flex-col justify-center items-center h-screen">
        <p className="text-red-500 mb-4">Lỗi khi tải bản đồ: {mapError}</p>
        <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full">
      {/* Location request dialog */}
      {showLocationRequest && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50">
          <Card className="p-4 shadow-lg max-w-sm">
            <h3 className="font-bold mb-2">Chia sẻ vị trí?</h3>
            <p className="text-sm mb-4">
              Giúp hiển thị trung tâm thể thao gần bạn
            </p>
            <div className="flex gap-2">
              <Button onClick={handleDenyLocation} variant="outline" size="sm">
                Không
              </Button>
              <Button
                onClick={handleGetLocation}
                className="bg-[#00e6ad] hover:bg-[#00cc99]"
                size="sm"
              >
                Cho phép
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Dialog
        open={!!selectedCenter}
        onOpenChange={(isOpen) => !isOpen && setSelectedCenter(null)}
      >
        <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
          {selectedCenter && (
            <>
              <DialogHeader>
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#00e6ad]">
                      {selectedCenter.avatarImage && (
                        <img
                          src={selectedCenter.avatarImage}
                          alt={selectedCenter.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <DialogTitle className="text-xl font-semibold text-left">
                      {selectedCenter.name}
                    </DialogTitle>
                    <div className="text-left text-sm flex items-center text-gray-500">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-1"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                      </svg>
                      {selectedCenter.address?.street},{" "}
                      {selectedCenter.address?.ward}
                    </div>

                    {userLocation &&
                      selectedCenter.latitude &&
                      selectedCenter.longitude && (
                        <Badge className="bg-blue-100 text-blue-800 mt-1">
                          {calculateDistance(
                            userLocation.lat,
                            userLocation.lng,
                            selectedCenter.latitude,
                            selectedCenter.longitude
                          ).toFixed(1)}{" "}
                          km
                        </Badge>
                      )}
                  </div>
                </div>
              </DialogHeader>

              {selectedCenter.images && selectedCenter.images.length > 0 && (
                <div className="mt-4 mb-4">
                  <img
                    src={selectedCenter.images[0]}
                    alt={selectedCenter.name}
                    className="w-full h-44 object-cover rounded-md"
                  />
                </div>
              )}

              <div className="space-y-6 mt-2 mb-4">
                <div>
                  <h3 className="font-medium mb-1 flex items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    Địa chỉ
                  </h3>
                  <p className="text-gray-600 ml-7">
                    {selectedCenter.address?.street},{" "}
                    {selectedCenter.address?.ward},{" "}
                    {selectedCenter.address?.district},{" "}
                    {selectedCenter.address?.province}
                  </p>
                </div>

                {selectedCenter.phoneNumber && (
                  <div>
                    <h3 className="font-medium mb-1 flex items-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                      </svg>
                      Số điện thoại
                    </h3>
                    <p className="text-gray-600 ml-7">
                      {selectedCenter.phoneNumber}
                    </p>
                  </div>
                )}

                {selectedCenter.amenities &&
                  selectedCenter.amenities.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-2 flex items-center">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mr-2"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 3h18v18H3zM12 8v8m-4-4h8"></path>
                        </svg>
                        Tiện ích
                      </h3>
                      <div className="flex flex-wrap gap-2 ml-7">
                        {selectedCenter.amenities.map((amenity, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="bg-gray-100"
                          >
                            {amenity}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                {parseCourtImages(selectedCenter).length > 0 && (
                  <div>
                    <h3 className="font-medium mb-2 flex items-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect
                          x="3"
                          y="3"
                          width="18"
                          height="18"
                          rx="2"
                          ry="2"
                        ></rect>
                        <line x1="3" y1="9" x2="21" y2="9"></line>
                        <line x1="9" y1="21" x2="9" y2="9"></line>
                      </svg>
                      Hình ảnh sân
                    </h3>
                    <div className="grid grid-cols-2 gap-2 ml-7 mt-2">
                      {parseCourtImages(selectedCenter)
                        .slice(0, 2)
                        .map((img, index) => (
                          <div
                            key={index}
                            className="rounded-md overflow-hidden"
                          >
                            <img
                              src={img}
                              alt={`Sân ${index + 1}`}
                              className="w-full h-24 object-cover cursor-pointer hover:opacity-90"
                              onClick={() =>
                                openImageModal(
                                  parseCourtImages(selectedCenter),
                                  index
                                )
                              }
                            />
                          </div>
                        ))}
                    </div>
                    {parseCourtImages(selectedCenter).length > 2 && (
                      <p className="text-sm text-gray-500 italic text-center mt-1">
                        +{parseCourtImages(selectedCenter).length - 2} ảnh khác
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-4 mt-6">
                <Button
                  className="flex-1 bg-black hover:bg-gray-900"
                  onClick={() =>
                    (window.location.href = `/customer/sportcenterdetail/${selectedCenter._id}`)
                  }
                >
                  Xem chi tiết
                </Button>

                {userLocation &&
                  selectedCenter.latitude &&
                  selectedCenter.longitude && (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${selectedCenter.latitude},${selectedCenter.longitude}`;
                        window.open(url, "_blank");
                      }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="22 12 18 8 14 12"></polyline>
                        <path d="M18 8v8"></path>
                        <path d="M2 8l4 4 4-4"></path>
                        <path d="M6 12v8"></path>
                      </svg>
                      Chỉ đường
                    </Button>
                  )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Image Modal/Lightbox */}
      <Dialog
        open={imageModal.isOpen}
        onOpenChange={(open) =>
          !open && setImageModal((prev) => ({ ...prev, isOpen: false }))
        }
      >
        <DialogContent className="max-w-4xl p-0 bg-black border-none overflow-hidden max-h-[90vh]">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Close button */}
            <button
              onClick={() =>
                setImageModal((prev) => ({ ...prev, isOpen: false }))
              }
              className="absolute top-2 right-2 z-50 bg-black bg-opacity-50 rounded-full p-1 text-white hover:bg-opacity-70"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Navigation buttons */}
            {imageModal.images.length > 1 && (
              <>
                <button
                  onClick={() => navigateImages("prev")}
                  className="absolute left-2 z-50 bg-black bg-opacity-50 rounded-full p-2 text-white hover:bg-opacity-70"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={() => navigateImages("next")}
                  className="absolute right-2 z-50 bg-black bg-opacity-50 rounded-full p-2 text-white hover:bg-opacity-70"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Current image */}
            {imageModal.images.length > 0 && (
              <div className="w-full h-full flex items-center justify-center p-4">
                <img
                  src={imageModal.images[imageModal.currentIndex]}
                  alt={`Full view ${imageModal.currentIndex + 1}`}
                  className="max-w-full max-h-[80vh] object-contain"
                />
              </div>
            )}

            {/* Image counter */}
            <div className="absolute bottom-4 left-0 right-0 text-center text-white">
              {imageModal.currentIndex + 1} / {imageModal.images.length}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Map container */}
      <div
        ref={mapContainer}
        className="absolute inset-0 w-full h-full"
        style={{ minHeight: "400px" }}
      />

      {/* Loading overlay - CHỈ HIỆN KHI THỰC SỰ ĐANG KHỞI TẠO MAP */}
      {(!containerReady || (!mapLoaded && !mapError)) && (
        <div className="absolute inset-0 flex justify-center items-center bg-gray-100">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p>
              {!containerReady
                ? "Đang khởi tạo container..."
                : "Đang tải bản đồ..."}
            </p>
          </div>
        </div>
      )}

      {/* Styles */}
      <style>
        {`
        .mapboxgl-popup-content {
          padding: 10px;
          border-radius: 4px;
          font-family: inherit;
        }
        .mapboxgl-popup-tip {
          border-top-color: white;
        }
        `}
      </style>
      <style jsx>{`
        .mapboxgl-ctrl-top-right {
          top: 80px !important;
        }
      `}</style>

      {/* Court type filter - Góc trên trái */}
      <div
        className="absolute top-24 left-4 z-40 bg-white rounded-lg shadow-md p-4"
        style={{ width: "18rem", maxWidth: "90%" }}
      >
        <div className="space-y-4">
          {/* Tiêu đề */}
          <div className="flex justify-between items-center">
            <h3 className="font-medium">Bộ lọc</h3>
            <Badge variant="outline">{filteredSportCenters.length} sân</Badge>
          </div>

          {/* Lọc theo loại sân - giữ nguyên phần hiện tại */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Loại sân</label>
            <Select
              value={selectedCourtType}
              onValueChange={handleCourtTypeChange}
            >
              <SelectTrigger className="w-full text-sm">
                <SelectValue placeholder="Tất cả loại sân" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại sân</SelectItem>
                {courtTypes.map((courtType) => (
                  <SelectItem key={courtType._id} value={courtType._id}>
                    <div className="flex items-center gap-2">
                      {courtType.imageIcon && (
                        <img
                          src={courtType.imageIcon}
                          alt={courtType.name}
                          className="w-4 h-4 object-contain"
                        />
                      )}
                      <span>{courtType.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Lọc theo tỉnh/thành */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Tỉnh/Thành phố</label>
            <AddressCombobox
              options={provinces}
              value={filters.province}
              onSelect={handleProvinceChange}
              placeholder="Chọn tỉnh/thành phố"
              searchPlaceholder="Tìm tỉnh/thành phố..."
              loading={loadingProvinces}
            />
          </div>

          {/* Lọc theo phường/xã */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Phường/Xã</label>
            <AddressCombobox
              options={wards}
              value={filters.ward}
              onSelect={handleWardChange}
              placeholder="Chọn phường/xã"
              searchPlaceholder="Tìm phường/xã..."
              disabled={!filters.province}
              loading={loadingWards}
            />
          </div>

          {/* Nút reset bộ lọc */}
          <Button
            variant="outline"
            className="w-full text-sm"
            onClick={resetFilters}
          >
            Xóa bộ lọc
          </Button>
        </div>
      </div>
    </div>
  );
}
